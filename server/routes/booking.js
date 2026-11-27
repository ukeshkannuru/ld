import { issueDeliveryCode } from "../controllers/delivery.js";
import { Router } from "express"; import { protect, roles } from "../middleware/auth.js"; import *as c from "../controllers/booking.js"; const r = Router(); r.use(protect); r.post("/", roles("customer"), c.create); r.post("/fare-preview", roles("customer"), c.preview); r.get("/mine", roles("customer", "driver"), c.mine); r.get("/available", roles("driver"), c.available); r.get("/:id", c.get); r.patch("/:id/accept", roles("driver"), c.accept); r.patch("/:id/status", roles("driver", "admin"), c.status); r.patch("/:id/location", roles("driver"), c.location); r.post("/:id/delivery-code", roles("customer"), issueDeliveryCode);
export default r;

