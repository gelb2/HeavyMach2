# HeavyMach2 (Gemini · Antigravity 진입)

[공통 작업 지침](AGENTS.md)을 먼저 읽는다. 이 저장소의 규칙 정본은 `AGENTS.md`이며, 규칙을 이 파일에 중복 정의하지 않는다.

## 저장소 진입 및 연동

- 스킬 정본은 [.agents/skills/](.agents/skills/)이며 기존 [CLAUDE.md](CLAUDE.md)·[.githooks/](.githooks/)를 보존한다.

## 3사 모델 협업·대체(Fallback) 및 업무 규율

- **단일 정본·비파괴 보존**: 규칙 정본은 [AGENTS.md](AGENTS.md)이며, 기존 Claude(`.claude/`, `CLAUDE.md`)·Codex(`.codex/`) 설정을 삭제하거나 덮어쓰지 않는다.
- **3사 협업 및 1모델 부재 대체**: Codex·Claude·Antigravity(Gemini)가 역할을 분담하되, 어느 한 모델이 한도·계정 정지·장애로 부재하면 남은 두 모델이 구현과 독립 검수를 교차 담당한다. 한 모델이 임시로 단독 수행할 때도 구현 세션이 스스로 통과를 선언하지 않고, Antigravity에서는 `define_subagent`·`invoke_subagent`로 별도 독립 서브에이전트 컨텍스트에 실제 `git diff`와 사용자 원문만 넘겨 검수한다. 실제 사용 모델과 대체 사유를 보고에 남긴다.
- **증거 기반 보고와 작업 위생**: 같은 턴의 실제 도구 실행과 출력 없이 완료·커밋·병합·배포·테스트 통과를 보고하지 않는다. 작업 종료 전 `git status`, `git branch --no-merged`, `git worktree list`, `git stash list`를 확인해 미커밋과 병합 완료 워크트리를 남기지 않는다.
- **안전 연극·전역 오염 금지**: 비용(과금)·계정/자격증명·사용자 소유물 삭제 외에는 이미 지시받은 일을 되묻지 않는다. `~/.gemini`, `~/.claude`, `~/.codex`, `~/.agents` 전역 폴더에 어떤 설정도 추가·수정하지 않는다.
