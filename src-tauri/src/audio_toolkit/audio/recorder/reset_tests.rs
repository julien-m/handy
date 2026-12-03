use super::{
    lock_samples, run_consumer, AudioRecorder, CaptureProcessor, CaptureTransportState, Cmd,
    VadPolicy,
};
use crate::audio_toolkit::constants::WHISPER_SAMPLE_RATE;
use rtrb::{Consumer, RingBuffer};
use std::error::Error;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    mpsc, Arc,
};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};

const DEADLINE: Duration = Duration::from_secs(2);

fn spawn_capture(
    consumer: Consumer<f32>,
    commands: mpsc::Receiver<Cmd>,
    transport: Arc<CaptureTransportState>,
    observed: mpsc::Sender<Vec<f32>>,
) -> JoinHandle<()> {
    thread::spawn(move || {
        let processor = CaptureProcessor::new(
            WHISPER_SAMPLE_RATE,
            None,
            None,
            Some(Arc::new(move |frame| {
                let _ = observed.send(frame.to_vec());
            })),
            Instant::now(),
        );
        run_consumer(
            processor,
            consumer,
            commands,
            transport,
            Arc::new(AtomicBool::new(false)),
        );
    })
}

fn wait_for_pause(transport: &CaptureTransportState) {
    let started = Instant::now();
    while !transport.pause_requested.load(Ordering::Acquire) {
        assert!(started.elapsed() < DEADLINE, "pause was not requested");
        thread::yield_now();
    }
}

#[test]
fn reset_live_dictation_keeps_only_the_audio_after_the_last_cutoff() -> Result<(), Box<dyn Error>> {
    let frame_samples = (WHISPER_SAMPLE_RATE * 30 / 1000) as usize;
    let (mut producer, consumer) = RingBuffer::<f32>::new(WHISPER_SAMPLE_RATE as usize);
    let transport = Arc::new(CaptureTransportState::default());
    let (commands, command_rx) = mpsc::channel();
    let (observed, observed_rx) = mpsc::channel();
    let worker = spawn_capture(consumer, command_rx, Arc::clone(&transport), observed);
    let (ready, ready_rx) = mpsc::channel();
    commands.send(Cmd::Start(VadPolicy::Disabled, Instant::now(), ready))?;

    let discarded_segments = [[0.25, 0.3], [0.45, 0.6]];
    let retained = [0.8, 0.9];
    for discarded in discarded_segments {
        let chunk = discarded.repeat(frame_samples / discarded.len());
        AudioRecorder::write_input_to_ring(&chunk, 1, None, &mut producer, &transport);
        assert_eq!(
            &observed_rx.recv_timeout(DEADLINE)?[..discarded.len()],
            &discarded
        );

        let (cutoff, cutoff_rx) = mpsc::channel();
        commands.send(Cmd::Reset(Box::new(move || {
            let _ = cutoff.send(());
        })))?;
        wait_for_pause(&transport);
        // The producer publishes its final old block after receiving the pause request.
        AudioRecorder::write_input_to_ring(&discarded, 1, None, &mut producer, &transport);
        cutoff_rx.recv_timeout(DEADLINE)?;
    }
    let fresh_chunk = retained.repeat(frame_samples / retained.len());
    AudioRecorder::write_input_to_ring(&fresh_chunk, 1, None, &mut producer, &transport);
    assert_eq!(
        &observed_rx.recv_timeout(DEADLINE)?[..retained.len()],
        &retained
    );
    ready_rx.recv_timeout(DEADLINE)?;

    let (reply, reply_rx) = mpsc::channel();
    commands.send(Cmd::Stop(reply))?;
    wait_for_pause(&transport);
    AudioRecorder::write_input_to_ring(&retained, 1, None, &mut producer, &transport);
    let saved = reply_rx.recv_timeout(DEADLINE)?;
    assert_eq!(&saved[..retained.len()], &retained);
    assert!(saved
        .iter()
        .all(|sample| retained.contains(sample) || *sample == 0.0));

    commands.send(Cmd::Shutdown)?;
    assert!(worker.join().is_ok(), "consumer should exit");
    Ok(())
}

#[test]
fn reset_live_dictation_never_salvages_an_unprocessed_prefix() -> Result<(), Box<dyn Error>> {
    let mut recorder = AudioRecorder::new()?;
    let (commands, consumer) = mpsc::channel();
    recorder.cmd_tx = Some(commands);
    lock_samples(&recorder.salvage).push(0.5);

    let (finished, pending) = mpsc::channel();
    assert!(recorder.reset_recording(move || {
        let _ = finished.send(());
    }));
    drop(consumer); // The capture worker died before reaching the reset.
    assert!(pending.try_recv().is_err());
    assert!(recorder.stop()?.is_empty());
    Ok(())
}
