import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI!);

export async function connectMongoDB() {
  await client.connect();

  await client.db("admin").command({ ping: 1 });

  console.log("MongoDB connected successfully");

  return client;
}

export default client;