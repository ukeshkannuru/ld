import api from "./api";

export const auth = {

    register: (data) =>
        api.post("/auth/register", data)
            .then((response) => response.data),

    login: (data) =>
        api.post("/auth/login", data)
            .then((response) => response.data),

    me: () =>
        api.get("/auth/me")
            .then((response) => response.data)

};