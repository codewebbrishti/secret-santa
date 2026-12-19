
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
    base: "/secret-santa/",

    build: {
        rollupOptions: {
            input: {
                index: resolve(import.meta.dirname, "index.html"),
                login: resolve(import.meta.dirname, "login.html"),
                register: resolve(import.meta.dirname, "register.html"),
                dashboard: resolve(import.meta.dirname, "dashboard.html"),
                createGroup: resolve(import.meta.dirname, "create-group.html"),
                myGroups: resolve(import.meta.dirname, "my-groups.html"),
                group: resolve(import.meta.dirname, "group.html")
            }
        }
    }
});
