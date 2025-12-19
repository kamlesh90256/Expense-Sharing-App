import User from '../models/User.js';

export async function createUser(req, res) {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

export async function listUsers(req, res) {
  const users = await User.find().lean();
  res.json(users);
}
