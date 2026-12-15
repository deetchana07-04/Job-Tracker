function buildRecommendations(user) {
  const profile = user.profile || {};
  const degree = profile.degree || '';
  const skills = profile.skills || '';
  const targetRole = profile.targetRole || '';

  if (user.careerStage === 'Student') {
    return [
      { title: 'Campus placements', query: `${degree} campus placement jobs` },
      { title: 'Student internships', query: `${degree} student internships` },
      { title: 'Graduate trainee roles', query: `graduate trainee jobs ${degree}` },
    ];
  }

  if (user.careerStage === 'Fresher') {
    return [
      { title: 'Entry-level jobs', query: `${degree} entry level jobs` },
      { title: 'Internships', query: `${degree} internships ${skills}` },
      { title: 'Jobs matching your skills', query: `${skills || degree} fresher jobs` },
    ];
  }

  if (user.careerStage === 'Experienced') {
    return [
      { title: 'Roles matching your target', query: `${targetRole || 'experienced'} ${skills} jobs` },
      { title: 'Jobs matching your skills', query: `${skills || 'experienced'} jobs` },
      { title: 'Next-step opportunities', query: `${targetRole || 'experienced'} senior roles` },
    ];
  }

  return [];
}

function searchLinks(query) {
  const encodedQuery = encodeURIComponent(query.trim().replace(/\s+/g, ' '));
  return [
    { label: 'Indeed', href: `https://www.indeed.com/jobs?q=${encodedQuery}` },
    { label: 'LinkedIn', href: `https://www.linkedin.com/jobs/search/?keywords=${encodedQuery}` },
  ];
}

export default function Recommendations({ user }) {
  const recommendations = buildRecommendations(user);
  if (recommendations.length === 0) return null;

  return (
    <section className="recommendations" aria-labelledby="recommendations-title">
      <div className="recommendations-heading">
        <div>
          <h2 id="recommendations-title">Suggested job searches</h2>
          <p>Based on your {user.careerStage.toLowerCase()} profile.</p>
        </div>
      </div>
      <div className="recommendations-grid">
        {recommendations.map((recommendation) => (
          <article className="recommendation-card" key={recommendation.title}>
            <h3>{recommendation.title}</h3>
            <p>{recommendation.query.trim().replace(/\s+/g, ' ')}</p>
            <div className="recommendation-links">
              {searchLinks(recommendation.query).map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
                  Search {link.label}
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
