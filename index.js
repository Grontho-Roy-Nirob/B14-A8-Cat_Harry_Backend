import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import { createRemoteJWKSet, jwtVerify } from "jose";
import cors from "cors";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 8000;

const client = new MongoClient(process.env.MONGODB_URI);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

app.use(cors());
app.use(express.json());

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  // console.log("Authorization Header:", authHeader);

  if (!authHeader) {
    return res.status(401).send({ msg: "Unauthorized!" });
  }
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).send({ msg: "Unauthorized!" });
  }

  const JWKS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
  );

  try {
    const { payload } = await jwtVerify(token, JWKS);
    // console.log("JWT Payload:", payload);
    next();
  } catch (error) {
    return res.status(500).send({ msg: "Server Error!" });
  }
};

const mongoClient = await connectToMongoDB();
const db = mongoClient.db(process.env.MONGODB_DB || "studiospace");
const studioCollection = db.collection("studios");
const bookingCollection = db.collection("bookings");

// Add a new studio to the database.
app.post("/add-studio", verifyToken, async (req, res) => {
  const data = req.body;
  const result = await studioCollection.insertOne(data);
  res.send(result);
});

// Get all studios from the database.
app.get("/studios", async (req, res) => {
  const result = await studioCollection.find().toArray();
  res.send(result);
});

// Get the first 6 studios from the database as featured studios.
app.get("/featured-studios", async (req, res) => {
  const result = await studioCollection.find().limit(6).toArray();
  res.send(result);
});

// Get all studio listings added by a specific owner using their email.
app.get("/my-listings/:email", verifyToken, async (req, res) => {
  const { email } = req.params;
  const result = await studioCollection.find({ ownerEmail: email }).toArray();
  res.send(result);
});

// Get a single studio's details by its ID.
app.get("/studio/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const result = await studioCollection.findOne({
    _id: new ObjectId(id),
  });
  res.send(result);
});

// Update a studio's information by its ID.
app.patch("/studio/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  const result = await studioCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: data },
  );
  res.json(result);
});

// Delete a studio from the database by its ID.
app.delete("/studio/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const result = await studioCollection.deleteOne({
    _id: new ObjectId(id),
  });
  res.json(result);
});

// Add a new booking to the database.
app.post("/booking", verifyToken, async (req, res) => {
  const data = req.body;
  data.status = "Pending";
  const result = await bookingCollection.insertOne(data);
  res.send(result);
});


// Get all bookings made by a specific user using their email.
app.get("/my-bookings/:email", verifyToken, async (req, res) => {
  const { email } = req.params;
  const result = await bookingCollection.find({ email: email }).toArray();
  res.send(result);
});

// Cancel a pending slot by PATCHing its status to "Cancelled".
app.patch("/my-bookings/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  const result = await bookingCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: data },
  );
  res.json(result);
});

// Confirm a booking by setting its status to "Confirmed".
app.patch("/my-bookings/:id/confirm", verifyToken, async (req, res) => {
  const { id } = req.params;
  const data = { status: "Confirmed" };
  const result = await bookingCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: data },
  );
  res.json(result);
});

// Delete a specific booking by its ID.
app.delete("/my-bookings/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const result = await bookingCollection.deleteOne({ _id: new ObjectId(id) });
  res.send(result);
});

app.get("/", (req, res) => {
  res.send({ message: "Server is running fine!" });
});

app.listen(PORT, () => {
  console.log(`Server is running at ${PORT}`);
});

export default app;
