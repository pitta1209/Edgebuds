#!/bin/bash
# 더블클릭하면 이 맥에서 Edgebuds 설치 파일(.dmg)을 만들어요.
# 인텔 맥(x64)용과 Apple 칩 맥(arm64)용을 둘 다 만들어요. macOS 12 Monterey 이상에서 돌아가요.
cd "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
pause() { echo; read -n 1 -s -r -p "아무 키나 누르면 창이 닫혀요"; echo; }

echo "=============================="
echo " Edgebuds 맥 설치 파일 만들기"
echo "=============================="

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js가 없어요."
  echo "https://nodejs.org/en/download 에서 'Node.js 22 LTS' macOS 설치 파일(.pkg)을 받아 설치한 뒤 다시 더블클릭하세요."
  echo "(macOS 12에서는 Node 24 이상이 안 돌아가서 22를 써야 해요.)"
  pause; exit 1
fi

V=$(node -p "process.versions.node")
MAJOR=$(node -p "+process.versions.node.split('.')[0]")
MINOR=$(node -p "+process.versions.node.split('.')[1]")
echo "Node.js $V 발견"
if [ "$MAJOR" -lt 22 ] || { [ "$MAJOR" -eq 22 ] && [ "$MINOR" -lt 12 ]; }; then
  echo "Node.js가 너무 오래됐어요. 22.12 이상이 필요해요."
  echo "https://nodejs.org/en/download 에서 'Node.js 22 LTS' macOS 설치 파일(.pkg)을 받아 설치하세요."
  echo "(macOS 12에서는 Node 24 이상이 안 돌아가서 22를 써야 해요.)"
  pause; exit 1
fi

echo
echo "1/2 필요한 파일 받는 중… (처음엔 몇 분 걸려요)"
npm install --no-audit --no-fund || { echo "설치 중 문제가 생겼어요. 위의 오류를 캡처해서 보내주세요."; pause; exit 1; }

echo
echo "2/2 설치 파일 만드는 중…"
npm run dist:mac || { echo "만드는 중 문제가 생겼어요. 위의 오류를 캡처해서 보내주세요."; pause; exit 1; }

echo
echo "완료! dist 폴더에 설치 파일이 생겼어요."
echo "  인텔 맥:    Edgebuds-*-Mac-x64.dmg"
echo "  Apple 칩 맥: Edgebuds-*-Mac-arm64.dmg"
open dist
pause
