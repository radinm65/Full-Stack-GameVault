import express from "express";

const app = express();



// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }))

app.use((req, res, next): void => {

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
    );
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type"
    );

    if (req.method === "OPTIONS") {
        res.sendStatus(200);
        return;
    }

    next();
});

export default app;