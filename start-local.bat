@echo off
echo Starting CureHive Nepal Locally...

:: Start MongoDB (assuming it's installed as a service, otherwise manual start needed)
echo Make sure MongoDB is running locally on port 27017!

:: Start the Backend in a new command window
echo Starting Backend...
start cmd /k "cd backend && npm run dev"

:: Start the Frontend in a new command window
echo Starting Frontend...
start cmd /k "npm run dev"

echo Both servers are starting up.
echo Backend API: http://localhost:5000
echo Frontend UI: http://localhost:5173
