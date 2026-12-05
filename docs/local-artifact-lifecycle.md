# 로컬 임시 파일과 배포 복사본

소스·빌드 도구/입력·원본 에셋·Git 이력·미커밋 작업·저장은 정리 대상에서 제외한다. 정식·치트 최종 실행본과 실제 배포/롤백에 필요한 버전을 먼저 식별하고, 저장 전과 작업 종료 전에 기기별·작업 사본의 같은 분류를 합산한다. 분류별 상한은 1,000,000,000바이트다. 초과를 해소하지 못한 경우 실제 위치·바이트·보류 이유를 남긴다.

## 새 임시 작업

저장소 루트에서 `python3 tools/temporary_workspace.py --receipt .local/maintenance/task-result.json -- <명령과 인자>`로 실행한다. 기록의 상위 디렉터리는 먼저 준비한다. 자식 명령은 환경 변수 `HM2_TASK_TEMP` 아래에 검증용 다운로드·임시 빌드·배포 복사본을 둔다. 필요한 최종 실행본은 검사 후 영구 보관 위치에 별도로 남긴다. 기존 소스 작업 사본과 사용자 저장을 임시 경로에 옮기지 않는다.

래퍼는 자기 호출에서 만든 디렉터리만 지운다. 성공·명령 실패·Ctrl-C/SIGINT·SIGTERM에서 자식 프로세스 그룹을 종료한 뒤 디렉터리를 제거하고 실제 잔류를 확인한다. 자식 종료 코드와 `residue`를 JSON에 쓴다. 정리/기록 오류를 성공으로 숨기지 않는다. SIGKILL·정전에는 종료 처리가 실행될 수 없으므로 다음 작업에서 남은 소유 경로와 사용 중 여부를 확인한다.

`tools/prepare_build_resources.py`와 `Desktop/Tauri/scripts/prepare.py`도 같은 문맥을 사용한다. 검증된 캐시/최종 frontend·아이콘은 유지하고, 이번 호출의 중간 다운로드·staging만 제거한다. 표준 라이브러리의 [TemporaryDirectory](https://docs.python.org/3/library/tempfile.html#tempfile.TemporaryDirectory)와 [독립 자식 세션](https://docs.python.org/3/library/subprocess.html#popen-constructor)을 사용하며 새 게임 런타임은 추가하지 않는다.

## 브라우저 검증

`Web/tests/browser-smoke.mjs`의 세 임시 프로필 경로는 `HM2_TASK_TEMP`가 있으면 그 아래에서 만든다. 실행기 생성 실패, 설치 해제 실패, context 종료 실패에도 `closeProfile`이 프로필 제거와 잔류 검사를 수행한다. context 종료 오류는 지우지 않고 상위 검사에 전달한다. 실제 사용자 브라우저 프로필은 대상으로 삼지 않는다. 취소까지 처리하려면 위 래퍼로 브라우저 검사 명령을 실행한다.

## 검사와 기록

- Python: `python3 -m unittest discover -s tests -p test_temporary_workspace.py -v`
- Tauri 패키지: `python3 -m unittest discover -s Desktop/Tauri/tests -p test_prepare.py -v`
- 자원 준비: `python3 -m unittest discover -s tests -p test_prepare_build_resources.py -v`
- 브라우저 프로필: `node --test Web/tests/profile-cleanup.test.mjs`

성공/실패/취소, 실행 파일 없음, 기록과 임시 경로의 같은 상위 폴더, 실행기 생성/종료 실패를 검사한다. 이웃 소스·입력은 그대로여야 한다. 실제 정리에서는 삭제 전후 정상/치트 앱 서명·해시, 준비 에셋, 해당 컴파일·실행 검사와 배포 파일을 대조한다. 삭제 경로·바이트·복구 근거·보류 이유와 최종 분류별 용량을 남긴다. 다른 세션의 삭제를 자기 확보 용량으로 합산하지 않는다.

2026-11-27 실행 기록은 로컬 `.local/maintenance/storage-20261127/`에 있다. 캐시286경로와 이전 검증의 동일한 배포 payload2개를 정리했다. 소스/입력·저장과 기존 사용자 문서는 보존했다. 보고/검증 자료의 1GB 초과는 남아 있으며, 기록에서 보류한 과거 원본 비교/실패 자료와 다른 세션의 정리 범위를 함께 확인한다.
