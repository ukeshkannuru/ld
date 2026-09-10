import React, {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { auth } from "../services/auth";

const C = createContext();

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        const token =
            sessionStorage.getItem("lt_token");

        if (!token) {
            setLoading(false);
            return;
        }

        auth.me()
            .then(setUser)
            .catch(() => {
                sessionStorage.removeItem("lt_token");
                setUser(null);
            })
            .finally(() => {
                setLoading(false);
            });

    }, []);


    const login = (data) => {

        sessionStorage.setItem(
            "lt_token",
            data.token
        );

        setUser(data.user);
    };


    const logout = () => {

        sessionStorage.removeItem("lt_token");

        setUser(null);
    };


    return (
        <C.Provider
            value={{
                user,
                loading,
                login,
                logout
            }}
        >
            {children}
        </C.Provider>
    );
}


export const useAuth = () => useContext(C);