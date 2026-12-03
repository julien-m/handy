"""Prove that Handy's local LiveSpec catalogs enforce the upstream fixture contract."""

import shutil
from pathlib import Path

import pytest

from validator.conventions_ast.backends.ast_grep import AstGrepBackend
from validator.conventions_ast.catalog import load_ast_catalogs
from validator.conventions_ast.models import AstRule, AstSourceFile
from validator.conventions_gates import DEFAULT_AST_CATALOGS

PROJECT_ROOT = Path(__file__).resolve().parents[1]
LOCAL_CATALOGS = [path for path in DEFAULT_AST_CATALOGS if (PROJECT_ROOT / path).is_file()]
LOCAL_RULES = [
    rule
    for catalog in load_ast_catalogs(LOCAL_CATALOGS, project_root=PROJECT_ROOT)
    for rule in catalog.rules
]


def test_catalogs_supply_rules() -> None:
    assert LOCAL_RULES


@pytest.mark.skipif(shutil.which("sg") is None, reason="ast-grep (sg) is not installed")
@pytest.mark.parametrize("rule", LOCAL_RULES, ids=lambda rule: rule.id)
def test_catalog_matches_only_the_fail_fixture(rule: AstRule) -> None:
    backend = AstGrepBackend()
    for fixture, should_match in ((rule.fixtures.pass_path, False), (rule.fixtures.fail_path, True)):
        path = PROJECT_ROOT / fixture
        source = AstSourceFile(path=path, text=path.read_text(encoding="utf-8"), language=rule.language)
        result = backend.scan(rules=(rule,), source_files=(source,))
        assert result.info.status == "available"
        assert bool(result.matches) is should_match, fixture
