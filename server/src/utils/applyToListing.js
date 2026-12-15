const Job = require('../models/Job');

module.exports = async function applyToListing(listing, owner) {
  const existing = await Job.findOne({ owner, sourceListing: listing._id });
  if (existing) return { existing };

  const application = await Job.create({
    owner,
    sourceListing: listing._id,
    company: listing.company,
    role: listing.title,
    status: 'Applied',
    location: listing.location,
    salary: listing.salaryMin,
    description: listing.description,
    link: listing.applicationUrl,
    experienceLevel: listing.experienceLevel,
    jobType: listing.jobType,
    workMode: listing.workMode,
    skills: listing.requiredSkills,
    eligibility: listing.eligibility && listing.eligibility.qualification || '',
    timeline: [{ status: 'Applied', note: 'Applied from job listing' }],
  });
  return { application };
};
