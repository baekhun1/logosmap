# 다른 PC에서 개발 환경 셋팅하기 (Windows)

`C:\dev\logosmap` 폴더에 같은 개발 환경을 만드는 순서입니다. 명령은 모두 PowerShell에서 한 줄씩 실행합니다.

## 1. PC 시계 확인

Windows 설정 → 시간 및 언어 → 날짜 및 시간에서 시계가 맞는지 봅니다.
시계가 며칠 틀리면 `npm install`이 `CERT_NOT_YET_VALID` 오류로 실패합니다.

## 2. Git과 Node.js 설치

이미 있으면 건너뜁니다. Node.js는 22.12 이상이면 됩니다. (기존 PC: Node 26.15.1, Git 2.55.0)

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id OpenJS.NodeJS -e
```

**설치 후 PowerShell을 완전히 닫고 새로 엽니다.** 그다음 버전이 나오는지 확인합니다.

```powershell
git --version
```

```powershell
node -v
```

## 3. Git 사용자 설정

기존 PC와 같은 이름과 GitHub 이메일을 넣습니다.

```powershell
git config --global user.name "baek hun"
```

```powershell
git config --global user.email "여기에_GitHub_이메일"
```

## 4. 프로젝트 받기

```powershell
New-Item -ItemType Directory -Force C:\dev
```

```powershell
git clone https://github.com/baekhun1/logosmap.git C:\dev\logosmap
```

`already exists and is not an empty directory` 오류가 나오면 폴더가 이미 있는 것입니다.
지우지 말고 안에 무엇이 있는지 먼저 확인하세요.

## 5. 패키지 설치와 실행

```powershell
Set-Location C:\dev\logosmap
```

```powershell
npm.cmd install
```

```powershell
npm.cmd run dev
```

브라우저에서 http://localhost:5173 을 엽니다. 지도가 나오고 오른쪽 아래에 지명 수가 표시되면 완료입니다.
서버를 끌 때는 PowerShell에서 `Ctrl + C`를 누릅니다.

> `npm` 대신 `npm.cmd`를 쓰는 이유: 새 PC에서는 PowerShell 실행 정책 때문에 `npm`이 막힐 수 있습니다.

## 6. 작업하고 배포하기

작업을 시작하기 전에는 항상 최신 내용을 먼저 받습니다.

```powershell
git pull
```

수정한 뒤 빌드가 되는지 확인합니다.

```powershell
npm.cmd run build
```

커밋하고 푸시합니다. **`main`에 푸시하면 Cloudflare가 자동으로 배포합니다.** PR은 만들지 않습니다.

```powershell
git add 수정한_파일
```

```powershell
git commit -m "변경 내용"
```

```powershell
git push
```

처음 푸시할 때 GitHub 로그인 창이 뜨면 브라우저에서 로그인합니다.

## PC를 옮겨 다닐 때

- 자리를 뜨기 전에 커밋하고 푸시합니다. 푸시하지 않은 작업은 다른 PC에서 보이지 않습니다.
- 다른 PC에서는 `git pull`부터 합니다.
- `node_modules`와 `dist`는 복사하지 않습니다. 각 PC에서 새로 만들어집니다.
