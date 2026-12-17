import app from "./api/app.js";
import "dotenv/config";
import { connectPostgres } from "./api/config/postgresql_database.js";
import { connectMongoDB } from "./api/config/mongodb_database.js";

const Port = process.env.PORT;

async function startServer() {
  try {
    await connectPostgres();
    await connectMongoDB();

    app.listen(Port, () => {
      console.log(`Server running on port ${Port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

