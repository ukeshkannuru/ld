# Load Transporter Final

MERN load transportation marketplace with customer/driver/admin roles, email and password login, driver verification, vehicle details/photos, distance/weight/vehicle-based fare calculation, booking, trip status updates, driver location, account menu and admin fare settings.

## Run
1. Install Node 20+ and MongoDB.
2. `npm install`
3. `npm run install-all`
4. Copy `server/.env.example` to `server/.env`.
5. `npm run dev`
6. Open http://localhost:5173

To make an account admin, change its MongoDB User document role to `admin`.

## Proof of delivery

Once the assigned driver marks arrival at the destination, the customer can generate a six-digit code in Booking Details and send it to the recipient. The recipient shares it with the driver at handoff. The assigned driver enters it in Trip Details. Both parties can then see the completion time. Codes expire after 30 minutes. Generating a replacement invalidates the previous code. Five incorrect attempts require a replacement.

## GitHub Pages

Select **GitHub Actions** in the repository's Pages settings. The Publish Load Transporter workflow builds the frontend on pushes to main or on manual dispatch. Without a hosted API, the landing page is available and sign-in displays the service status.

For live bookings, deploy the Express server with MongoDB and a private JWT_SECRET. Set CLIENT_URL on the server to the exact Pages origin (e.g. https://ukeshkannuru.github.io). Set the repository Actions variable VITE_API_URL to the public HTTPS API URL including /api, then rerun the workflow.
