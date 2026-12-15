require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const AdminSignupLock = require('../src/models/AdminSignupLock');

async function promoteAdmin() {
  const email = process.argv[2];
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Provide the email address of an existing account');
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/jobtrack');
  const normalizedEmail = email.trim().toLowerCase();
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin && existingAdmin.email !== normalizedEmail) {
    throw new Error('An admin account already exists');
  }
  if (!existingAdmin) {
    try {
      await AdminSignupLock.create({ _id: 'primary-admin' });
    } catch (error) {
      if (error.code === 11000) throw new Error('Admin account setup is already in progress or complete');
      throw error;
    }
  }

  const user = await User.findOneAndUpdate(
    { email: normalizedEmail },
    { role: 'admin' },
    { new: true, runValidators: true }
  );
  if (!user) {
    if (!existingAdmin) await AdminSignupLock.deleteOne({ _id: 'primary-admin' });
    throw new Error('No account found for that email');
  }
  console.log('Administrator role assigned.');
}

promoteAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
