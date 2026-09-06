# Load Transporter Final

MERN load transportation marketplace with customer/driver/admin roles, OTP login, driver verification, vehicle details/photos, distance/weight/vehicle-based fare calculation, booking, trip status updates, driver location, account menu and admin fare settings.

## Run
1. Install Node 20+ and MongoDB.
2. `npm install`
3. `npm run install-all`
4. Copy `server/.env.example` to `server/.env`.
5. `npm run dev`
6. Open http://localhost:5173

If SMTP/Twilio are not configured, local development OTPs are printed by the server and `123456` is accepted only outside production.

To make an account admin, change its MongoDB User document role to `admin`.
