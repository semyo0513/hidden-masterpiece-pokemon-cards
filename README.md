# 🃏 숨은 명작 발굴단: 포켓몬 카드 스타일 디지털 전시관

`code_artifact.md` 설계서를 바탕으로 제작된 **서버리스 참여형 디지털 전시관 웹앱**입니다.

## 📁 파일 구조
- `index.html` : 메인 SPA (로그인, 카드 스튜디오, 전시관/명예의 전당, 1:1 영업 배틀, 관리자 보스 레이드 대시보드)
- `css/style.css` : 전체 UI 레이아웃 및 대시보드 스타일
- `css/cards.css` : 포켓몬 카드 3D 플립, 진화 등급별 프레임(Basic / Rare R / Super Rare V / Ultra Rare ex), 홀로그램/틸트 애니메이션
- `js/api.js` : Google Apps Script 연동 및 로컬 데모 모드(`LocalStorage`) 폴백 API
- `js/cardRenderer.js` : 포켓몬 카드 DOM 생성 및 진화 등급 계산 엔진
- `js/app.js` : 상태 관리, 라우팅, Chart.js 통계, 배틀 타이머 및 인터랙션
- `gas/Code.gs` : Google Apps Script 백엔드 코드 (`Missions`, `Users`, `Cards`, `Likes`, `Comments`, `RaidStatus` 6개 시트 및 Google Drive 이미지 업로드)

## 🚀 바로 실행하기 (로컬 데모 모드)
별도의 백엔드 설정 없이도 브라우저 `LocalStorage` 기반 데모 모드로 모든 기능을 즉시 체험할 수 있습니다.
1. 프로젝트 폴더에서 정적 서버를 실행합니다:
   ```bash
   npx serve .
   # 또는 Python: python -m http.server 8080
   ```
2. 브라우저에서 접속 후 기본 미션 코드 `SAMHYUN2026`으로 학생 또는 교사 역할로 입장합니다.

## ☁️ Google Sheets + Drive + GitHub Pages 실제 배포
1. **Google Sheets**: 새 스프레드시트를 만들고 `[확장 프로그램] -> [Apps Script]`에 `gas/Code.gs`를 붙여넣습니다.
2. **시트 초기화**: 상단 함수에서 `setupSheets`를 실행하여 6개 시트를 생성합니다.
3. **Google Drive**: 이미지 저장용 폴더를 만들고 폴더 ID를 `gas/Code.gs`의 `DRIVE_FOLDER_ID`에 입력합니다.
4. **GAS 웹 앱 배포**: `[배포] -> [새 배포] -> 웹 앱 (액세스: 모든 사용자)`로 배포 후 URL을 복사합니다.
5. **연동**: 웹앱 로그인 화면 하단의 `⚙️ Google Apps Script 백엔드 연동 설정`에 복사한 URL을 입력하고 저장합니다.
6. **GitHub Pages**: 이 저장소를 GitHub에 푸시하고 `Settings -> Pages`에서 `main` 브랜치를 활성화하면 무료 호스팅이 완료됩니다.
