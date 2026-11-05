# sprite-gen 업데이트 반영 — 2026-11-05 KST

비교 범위: v2.44.0(기존 고정 버전) → v3.15.0(`2e60c68b54c1008ee411c211f4dbe4dddcf55016`).

## 가져온 것

- **measured background matte** (v3.5.0, `sprite_gen/frames/measured_matte.py`):
  `tools/sprite_pipeline/vendor/sprite_gen/measured_matte.py`에 그대로 복사했다.
  `sprite_gen._deps` import만 NumPy 직접 import로 바꿨다. recipe의 `matte: "measured"`로 쓴다.
  출처와 SHA-256은 `PROVENANCE.json`의 `additionalSources`에 기록했다.

## 가져오지 않은 것과 이유

- **recolor.py 변경**: `format_hex`를 유틸 모듈로 옮기고 `lower=True`를 붙인 리팩터링뿐이라 출력이 같다.
  v2.44.0 고정 버전을 유지한다.
- **NOTICE 추가분**: RIFE 관련 고지뿐이다. RIFE 코드를 가져오지 않았으므로 필요 없다.
- **키 색 인식 확장(v2.46.0), 기본 decontamination(v3.1.0)**: upstream의 자동 키 인식 경로에 해당한다.
  SpriteMake의 `chroma`는 키 색을 명시적으로 받으므로 적용할 곳이 없다. 색이 애매한 배경은 `matte: "measured"`로 처리한다.
- **RIFE 보간, GPU·클라우드 실행, 영상 루프 컷(v3.3~v3.15)**: SpriteMake에 영상 입력 경로가 없다.
- **rig layer**: v3.0.0에서 upstream이 삭제했다. SpriteMake는 사용한 적이 없다.

## 검증

- Python 3.12 + `requirements.txt` 환경에서 `tests/test_sprite_pipeline.py`를 22개 실행했다.
  새 테스트 `test_measured_matte_keys_unrecognised_flat_background`는 통과했다.
- 기존 테스트 18개(실패 15, 오류 3)는 HEAD에서도 똑같이 실패한다. 오류 3개는 Windows 심볼릭 링크 권한(WinError 1314) 때문이고,
  실패 15개는 bake CLI가 종료 코드 2를 반환하는 문제인데 원인은 아직 조사하지 않았다.
