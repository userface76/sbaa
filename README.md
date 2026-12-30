# 시브아 총동문회 — Cloudflare 독립 배포

1~38기, 약 1,200여 동문을 위한 홈페이지입니다. Sites에서 만든 네이비·골드 디자인과 기수 안내·역대 임원·공지·행사 달력·갤러리·커뮤니티·회원 검색·가입 문의 기능을 Cloudflare Workers에서 직접 운영하도록 옮겼습니다.

## Cloudflare에서 GitHub 연결

`userface@naver.com`으로 만든 총동문회용 Cloudflare 계정에서 **Workers & Pages → Create application → GitHub 연결**을 진행합니다.

| 항목 | 값 |
| --- | --- |
| 저장소 | `userface76/sbaa` |
| Worker 이름 | `sbaa` |
| 배포 브랜치 | `main` |
| 루트 경로 | `/` (저장소 루트) |
| 빌드 명령 | `npm run build` |
| 배포 명령 | `npm run deploy` |
| Node.js | 22 이상 |

정적 HTML만 올리는 Pages 업로드 대신 **Workers의 Git 연결**을 사용합니다. `/api/*`는 Worker가 처리하고 나머지는 정적 웹사이트로 서비스합니다. 코드·이미지·DB 마이그레이션을 모두 이 저장소에서 관리합니다. Git 연결과 필요한 Cloudflare 권한 승인은 계정 소유자가 수행해야 합니다.

### 저장소와 관리자 설정

1. `wrangler.jsonc`의 D1 `DB`와 R2 `BUCKET` 바인딩을 배포 시 프로비저닝합니다. D1 이름은 `sbaa-db`이며 R2 이름은 Cloudflare가 연결합니다. 기존 리소스가 있으면 실제 `database_id`/`bucket_name`을 명시해도 됩니다.
2. 배포 스크립트는 Worker 업로드 후 `wrangler d1 migrations apply DB --remote`로 스키마를 적용합니다. 빌드 토큰에 Workers 배포·D1 편집·R2 편집 권한이 필요합니다. 권한 오류가 나면 계정 소유자가 해당 배포 토큰 권한과 바인딩을 확인합니다.
3. Cloudflare Worker의 **Settings → Variables and Secrets**에 `ADMIN_PASSWORD`를 **Secret**으로 추가합니다. 16자 이상의 고유한 비밀번호를 설정하세요. GitHub나 채팅에 비밀번호를 넣지 마세요.
4. 사이트 `/#admin`에서 해당 비밀번호로 로그인합니다. 설정 전에는 관리자 쓰기 기능이 잠깁니다.
5. R2가 활성화되지 않은 계정은 소유자가 R2 사용 설정을 먼저 완료해야 합니다. 요금/결제 동의가 필요한 경우 직접 검토하고 진행합니다.

실제 Cloudflare 계정 연결·리소스 생성·관리자 Secret 설정은 계정에서 진행해야 하며, 저장소 업로드나 빌드 성공만으로 실서비스 배포가 완료된 것은 아닙니다.

## 운영

- 운영 관리: 기수 소개, 회원·회장·부회장, 역대 임원, 공지, 행사, 갤러리, 커뮤니티 글 등록·수정·삭제.
- 38개 기수 기본 구조는 유지하며 기수 소개를 수정할 수 있습니다.
- 회원 검색은 공개 동의를 확인한 이름·직책·소개·사진만 보여줍니다. 개인정보는 임의 등록하지 않았습니다.
- 방문자는 가입·문의·참가 신청을 제출합니다. 연락처는 관리자 조회에서만 반환합니다.
- 방문자가 작성한 커뮤니티 글은 **승인 대기**로 저장됩니다. 관리자가 커뮤니티의 게시 상태를 `게시`로 변경한 뒤 노출합니다.
- 사진(JPG/PNG/WebP), MP4는 최대 10MB이며 R2에 보관합니다. HTTPS 이미지·영상 주소 입력도 가능합니다.
- 관리자 비밀번호 원문은 DB에 저장하지 않습니다. 로그인 세션은 서버에 해시로 보관하고 8시간 뒤 만료됩니다. Secret 변경 시 기존 세션도 무효가 됩니다.
- 접수 상태는 관리자가 변경합니다. 이메일·문자 자동 발송과 개인별 회원 계정은 포함하지 않았습니다.
- `자료 내보내기`는 관리자용 전체 JSON 백업입니다. 접수 연락처가 들어갈 수 있으므로 비공개로 보관합니다.

## 개발·검증

```sh
npm ci
npm run build
npm run db:local
# .dev.vars.example을 .dev.vars로 복사하고 로컬 테스트용 ADMIN_PASSWORD 설정
npm run dev
```

```sh
npm test
```

테스트는 Cloudflare 호환 런타임에서 관리자 권한 검사, 세션/로그아웃, 입력 동의, 비공개 접수, 커뮤니티 승인, R2 파일 업로드를 검증합니다. 실제 Cloudflare 계정에는 테스트 자료를 쓰지 않습니다.

CLI 직접 배포 시 해당 계정으로 `npx wrangler login`을 완료한 후 `npm run deploy`를 실행합니다. 여러 계정을 쓰면 `CLOUDFLARE_ACCOUNT_ID`를 지정해 올바른 계정으로 배포합니다. 최초 관리자 Secret은 `npx wrangler secret put ADMIN_PASSWORD`로도 설정할 수 있습니다.

## 자료·공개 범위

가안 공지·일정·이미지는 예시로 표시했습니다. 인물·행사 실적을 실제 사실로 만들어 넣지 않았습니다. 서울 야경은 이 사이트를 위해 생성한 상징 이미지이며, 갤러리의 교류·숲 사진은 Unsplash 예시입니다. 일반 공개 전 운영 주체·개인정보 처리방침·보유 기간과 실제 콘텐츠를 확정하세요. 검색 수집 방지는 `index.html`, `public/robots.txt`, `public/_headers`에서 설정합니다.

코드에는 API 토큰·Cloudflare 로그인 비밀번호·관리자 실제 비밀번호·실제 회원 명단이 들어 있지 않습니다. 기존 Sites 사이트와 Cloudflare 사이트의 DB·업로드 파일은 별개이며, 이 작업은 사이트 원본을 옮깁니다. 실제 운영 자료 이관이 필요하면 별도 백업/가져오기 절차를 진행합니다.
