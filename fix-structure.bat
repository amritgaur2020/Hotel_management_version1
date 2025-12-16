@echo off
echo Moving index.html to root...
move public\index.html . 2>nul

echo Creating src\utils folder...
mkdir src\utils 2>nul

echo Creating placeholder files...
echo. > src\utils\auth.ts
echo. > src\utils\ui.ts
echo. > src\index.css
echo. > tsconfig.node.json

echo Done! Now manually edit the created files with the provided content.
echo Then run: npm install
echo Then run: npm run dev
pause
