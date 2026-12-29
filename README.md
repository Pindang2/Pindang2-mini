# Pindang2-mini

Pindang2가 만든 작은 도구들을 모았습니다. 각 프로젝트는 독립 저장소에서 개발하고, 이곳에는 함께 내려받을 수 있는 버전을 Git 서브모듈로 연결합니다.

[매일 한국 시간 오전 4시 17분](https://github.com/Pindang2/Pindang2-mini/actions/workflows/update-submodules.yml)에 각 프로젝트의 기본 브랜치를 확인합니다. 새 커밋이 있으면 이 저장소의 서브모듈 참조를 갱신합니다.

## 프로젝트

| 프로젝트 | 소개 | 사용 설명서 |
| --- | --- | --- |
| [JARIJIDO](https://github.com/Pindang2/JARIJIDO) | 엑셀 명단으로 좌석 배치도를 만들고 검색·인쇄가 가능한 HTML로 저장하는 오프라인 편집기 | [화면별 가이드 PDF](https://github.com/Pindang2/JARIJIDO/blob/main/docs/JARIJIDO-guide.pdf) |

**JARIJIDO만 사용하려면** [프로젝트 ZIP](https://github.com/Pindang2/JARIJIDO/archive/refs/heads/main.zip)을 내려받아 압축을 풀고, Chrome 또는 Edge에서 `index.html`을 여세요.

## 전체 프로젝트 내려받기

```sh
git clone --recurse-submodules https://github.com/Pindang2/Pindang2-mini.git
```

이미 복제했다면 저장소 폴더에서 다음 명령으로 각 프로젝트를 이 모음에 등록된 버전으로 맞출 수 있습니다.

```sh
git pull --ff-only
git submodule update --init --recursive
```

각 프로젝트의 최신 코드는 위 표의 개별 저장소에서 확인할 수 있습니다.
