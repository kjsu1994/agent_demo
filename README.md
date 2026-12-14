# 아틀리에 아카데미 — 학원 소개 & 실전 과제 공유·비교 플랫폼

Spring Boot 3.4(Java 17) + React/Vite(TypeScript) + PostgreSQL + Redis + MinIO + Gotenberg(LibreOffice) + Cloudflare Tunnel 기반의 풀스택 과제 공유·피드백 플랫폼입니다.

## 주요 기능
- **학원 소개 (외부 공개)** & **과제 갤러리 (로그인 + 강사 승인 회원 전용)**
- **대메뉴(`과제`) → 동적 중메뉴(카테고리)** 관리 (강사 콘솔에서 자유 추가/삭제)
- **출제형 과제 구조**: 강사 과제 출제(참고자료 다중 첨부) → 학생 다중 파일 제출
- **다운로드 없는 웹 즉시 문서 뷰어 & 자동 썸네일**:
  - 이미지(PNG/JPG/WEBP): 자동 썸네일 + 즉시 이미지 뷰어
  - PDF: Apache PDFBox로 1페이지 썸네일 생성 + `pdfjs-dist` 페이지/줌 뷰어
  - Office 문서(DOCX/PPTX/XLSX 등): **Gotenberg(LibreOffice)** 컨테이너로 자동 PDF 변환 + 1페이지 썸네일 생성
- **강사 공식 피드백 vs 일반 댓글 구조적 분리** (상태 뱃지: `피드백 완료` / `보완 필요` / `검토 대기`)
- **우수 과제(Best / Pin) 상단 고정** & **좌우 분할(Side-by-Side) 2개 과제 나란히 비교 뷰**

---

## MinIO 파일 저장 위치 (호스트 바인드 마운트)
- MinIO에 저장되는 모든 과제 파일/변환 PDF/썸네일은 도커 내부 볼륨이 아닌 **프로젝트 내 `./data/minio` 폴더**에 직접 저장됩니다.
- `docker-compose.yml`과 `docker-compose.infra.yml` 모두 `${MINIO_DATA_DIR:-./data/minio}:/data` 상대 경로를 사용하므로 **WSL Docker 엔진**과 **Windows Docker Desktop** 양쪽에서 하드코딩 없이 그대로 동작합니다.
- 다른 경로에 저장하고 싶다면 `.env` 파일의 `MINIO_DATA_DIR` 값만 변경하면 됩니다.

---

## 실행 방법

### 1. Docker Compose 전체 실행 (WSL Docker / Windows Docker 공용)
```bash
cp .env.example .env
# .env 파일에서 비밀번호 및 필요 시 CLOUDFLARE_TUNNEL_TOKEN 수정

# 로컬 확인용 (Cloudflare Tunnel 제외, http://localhost:8080 접속)
docker compose up -d --build

# 운영 배포용 (Cloudflare Tunnel 포함)
docker compose --profile tunnel up -d --build
```

### 2. 로컬 개발 모드 (인프라만 Docker / 앱은 로컬 실행)
```bash
# 1) DB, Redis, MinIO, Gotenberg만 실행
docker compose -f docker-compose.infra.yml up -d

# 2) 백엔드 실행 (Spring Boot)
cd backend
./gradlew bootRun

# 3) 프론트엔드 실행 (Vite)
cd frontend
npm install
npm run dev
```

### 3. Docker 없이 빠른 로컬 테스트 (`dev` 프로파일)
Docker를 켜지 않고도 H2 + 로컬 파일 스토리지 폴백으로 빠르게 UI/API를 확인할 수 있습니다.
```powershell
# 백엔드
cd backend
.\gradlew.bat bootRun --args="--spring.profiles.active=dev"

# 프론트엔드 (새 터미널)
cd frontend
npm run dev
```
- 접속 주소: `http://localhost:5173`
- 초기 데모 계정:
  - **강사**: `instructor@academy.local` / `instructor1234!`
  - **수강생**: `student1@academy.local` / `student1234!`

---

## 가비아 도메인 + Cloudflare Tunnel 운영 연결 가이드
1. **가비아(Gabia)** 도메인 관리에서 네임서버를 **Cloudflare**가 발급한 네임서버 2개로 변경합니다.
2. **Cloudflare Zero Trust 대시보드** → `Networks` → `Tunnels` → `Create a tunnel` → `Cloudflared` 선택.
3. 발급된 토큰(`eyJh...`)을 프로젝트 루트 `.env` 파일의 `CLOUDFLARE_TUNNEL_TOKEN=`에 입력합니다.
4. Tunnel 설정의 **Public Hostname**에 아래처럼 등록합니다:
   - Subdomain / Domain: 예) `academy.yourdomain.com`
   - Service Type: `HTTP`
   - URL: `frontend:80`
5. `docker compose --profile tunnel up -d --build` 실행 시 포트포워딩이나 SSL 인증서 수동 설정 없이 HTTPS로 즉시 연결됩니다.