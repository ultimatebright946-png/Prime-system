@echo off
REM Clears the WhatsApp session so the bot asks for a fresh pairing code. Run inside the Architect folder. Stop the bot first (Ctrl+C).
cd /d "%~dp0"
if exist "data\auth" rmdir /s /q "data\auth"
if exist "auth" rmdir /s /q "auth"
echo Local session deleted.
REM Also remove the session copy stored in Neon (otherwise it is restored on start). Needs NEON_DATABASE_URL in .env
node -e "require('dotenv').config();const u=process.env.NEON_DATABASE_URL;if(!u){console.log('No NEON_DATABASE_URL, skipping cloud');process.exit()}const h=new URL(u).host;fetch('https://'+h+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':u},body:JSON.stringify({query:\"delete from malfoy_kv where k like 'auth/%'\"})}).then(r=>console.log('Cloud session cleared:',r.status)).catch(e=>console.log('Cloud skip:',e.message))"
echo Done. Now run: npm start
pause
