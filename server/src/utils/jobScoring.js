function skillsList(values) {
  return values
    .flatMap((value) => String(value || '').split(','))
    .map((value) => value.trim())
    .filter(Boolean);
}

exports.matchListing = (listing, user) => {
  const requiredSkills = skillsList(listing.requiredSkills || []);
  const userSkills = new Set(skillsList([user.profile && user.profile.skills]).map((skill) => skill.toLowerCase()));
  const matchedSkills = requiredSkills.filter((skill) => userSkills.has(skill.toLowerCase()));
  const missingSkills = requiredSkills.filter((skill) => !userSkills.has(skill.toLowerCase()));

  return {
    percentage: requiredSkills.length
      ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
      : null,
    matchedSkills,
    missingSkills,
  };
};

exports.checkEligibility = (listing, user) => {
  const profile = user.profile || {};
  const criteria = listing.eligibility || {};
  const unmet = [];

  if (criteria.qualification) {
    const qualification = String(profile.degree || '').toLowerCase();
    if (!qualification.includes(criteria.qualification.toLowerCase())) {
      unmet.push(profile.degree ? `Requires ${criteria.qualification}` : 'Add your qualification to check this requirement');
    }
  }
  if (criteria.minCgpa != null) {
    if (profile.cgpa == null) unmet.push('Add your CGPA to check this requirement');
    else if (profile.cgpa < criteria.minCgpa) unmet.push(`Requires a CGPA of at least ${criteria.minCgpa}`);
  }
  if (criteria.minExperienceYears != null) {
    const experience = profile.workExperience ?? profile.yearsExperience;
    if (experience == null) unmet.push('Add your work experience to check this requirement');
    else if (experience < criteria.minExperienceYears) {
      unmet.push(`Requires at least ${criteria.minExperienceYears} years of experience`);
    }
  }

  return { eligible: unmet.length === 0, unmet };
};
