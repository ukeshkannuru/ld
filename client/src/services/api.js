import axios from "axios";

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : "/api")
});


api.interceptors.request.use((config) => {

    const token =
        sessionStorage.getItem("lt_token");

    if (token) {
        config.headers.Authorization =
            `Bearer ${token}`;
    }

    return config;
});


export default api;