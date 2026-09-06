import api from"./api";export const admin={fare:()=>api.get("/admin/fare-settings").then(r=>r.data),setFare:d=>api.patch("/admin/fare-settings",d).then(r=>r.data)};
