import { StudentProfile, AlumniProfile, Profile, MentorMatchResult } from '../types/database';

/**
 * Normalizes strings for case-insensitive matching and word boundaries.
 */
function normalizeString(str: string): string {
  return str.toLowerCase().trim().replace(/[^a-z0-9#+.]/g, '');
}

/**
 * Calculates transparent rule-based mentor recommendation score and matched features.
 * Evaluates technical skills, interests, preferred career domain, alumni expertise,
 * company/role experience, and mentorship availability.
 */
export function calculateMentorMatch(
  student: StudentProfile,
  alumni: AlumniProfile & { profile: Profile }
): MentorMatchResult {
  if (alumni.verification_status !== 'approved') {
    return {
      alumni,
      matchScore: 0,
      matchingSkills: [],
      matchingInterests: [],
      recommendationReason: 'Pending alumni verification',
    };
  }

  const studentSkills = (student.skills || []).map((s) => s.trim());
  const studentInterests = (student.interests || []).map((i) => i.trim());
  const studentPreferred = (student.preferred_mentorship_areas || []).map((p) => p.trim());
  const studentDomain = (student.preferred_career_domain || '').toLowerCase().trim();
  const studentCareer = (student.career_goals || '').toLowerCase();

  const alumniSkills = (alumni.skills || []).map((s) => s.trim());
  const alumniExpertise = (alumni.expertise || []).map((e) => e.trim());
  const alumniInterests = (alumni.mentorship_interests || []).map((m) => m.trim());
  const alumniRole = (alumni.job_role || '').toLowerCase();
  const alumniCompany = (alumni.company || '').toLowerCase();
  const isAvailable = alumni.is_available_for_mentorship !== false;

  // 1. Direct Skill Overlap (up to 45 pts)
  const matchingSkills: string[] = [];
  studentSkills.forEach((sSkill) => {
    const sNorm = normalizeString(sSkill);
    if (!sNorm) return;
    const isDirectMatch = alumniSkills.some((aSkill) => {
      const aNorm = normalizeString(aSkill);
      return aNorm === sNorm || aNorm.includes(sNorm) || sNorm.includes(aNorm);
    });
    const isExpertiseMatch = alumniExpertise.some((aExp) => {
      const eNorm = normalizeString(aExp);
      return eNorm === sNorm || eNorm.includes(sNorm) || sNorm.includes(eNorm);
    });

    if ((isDirectMatch || isExpertiseMatch) && !matchingSkills.includes(sSkill)) {
      matchingSkills.push(sSkill);
    }
  });

  // 2. Interest & Domain Overlap (up to 25 pts)
  const matchingInterests: string[] = [];
  const allStudentInterests = [...studentInterests, ...studentPreferred];
  allStudentInterests.forEach((sInt) => {
    const sNorm = normalizeString(sInt);
    if (!sNorm) return;

    const matchedInExpertise = alumniExpertise.some((aExp) => {
      const aNorm = normalizeString(aExp);
      return aNorm.includes(sNorm) || sNorm.includes(aNorm);
    });
    const matchedInMentorshipInterests = alumniInterests.some((aInt) => {
      const aNorm = normalizeString(aInt);
      return aNorm.includes(sNorm) || sNorm.includes(aNorm);
    });
    const matchedInRole = alumniRole.includes(sNorm);

    if ((matchedInExpertise || matchedInMentorshipInterests || matchedInRole) && !matchingInterests.includes(sInt)) {
      matchingInterests.push(sInt);
    }
  });

  // 3. Preferred Career Domain & Career Goal alignment (up to 20 pts)
  let careerDomainBonus = 0;
  const domainKeywords = [
    'software',
    'developer',
    'engineer',
    'data',
    'cloud',
    'security',
    'cyber',
    'ai',
    'ml',
    'frontend',
    'backend',
    'fullstack',
    'product',
    'devops',
    'sde',
    'architect',
  ];

  const combinedCareerText = `${studentDomain} ${studentCareer}`;
  if (studentDomain) {
    const domNorm = normalizeString(studentDomain);
    const domainDirect =
      alumniRole.includes(studentDomain) ||
      alumniExpertise.some((e) => normalizeString(e).includes(domNorm) || domNorm.includes(normalizeString(e))) ||
      alumniSkills.some((s) => normalizeString(s).includes(domNorm));
    if (domainDirect) careerDomainBonus += 10;
  }

  domainKeywords.forEach((kw) => {
    if (combinedCareerText.includes(kw)) {
      if (
        alumniRole.includes(kw) ||
        alumniCompany.includes(kw) ||
        alumniExpertise.some((e) => e.toLowerCase().includes(kw)) ||
        alumniSkills.some((s) => s.toLowerCase().includes(kw))
      ) {
        careerDomainBonus += 4;
      }
    }
  });
  careerDomainBonus = Math.min(careerDomainBonus, 20);

  // 4. Experience & Availability weighting (up to 10 pts)
  const expWeight = Math.min((alumni.experience || 0) * 1.5, 8) + (isAvailable ? 2 : -15);

  const totalSkillsWeight =
    studentSkills.length > 0
      ? (matchingSkills.length / Math.max(studentSkills.length, 1)) * 45
      : 15;

  const totalInterestsWeight =
    allStudentInterests.length > 0
      ? (matchingInterests.length / Math.max(allStudentInterests.length, 1)) * 25
      : 10;

  let calculatedScore = Math.round(totalSkillsWeight + totalInterestsWeight + careerDomainBonus + expWeight);

  if (matchingSkills.length > 0 && isAvailable && calculatedScore < 45) {
    calculatedScore = 45 + matchingSkills.length * 7;
  }

  const finalScore = Math.min(Math.max(calculatedScore, isAvailable ? 20 : 10), 98);

  let reason = '';
  if (!isAvailable) {
    reason = `Currently marked unavailable for new mentees • ${alumni.job_role} at ${alumni.company}`;
  } else if (matchingSkills.length > 0 && matchingInterests.length > 0) {
    reason = `Matches your skills in ${matchingSkills.slice(0, 2).join(', ')} and interest in ${matchingInterests[0]}`;
  } else if (matchingSkills.length > 0) {
    reason = `Strong skill overlap in ${matchingSkills.join(', ')}`;
  } else if (matchingInterests.length > 0) {
    reason = `Aligns with your interests in ${matchingInterests.join(', ')}`;
  } else if (careerDomainBonus >= 8) {
    reason = `Aligns with your career domain (${student.preferred_career_domain || alumni.job_role})`;
  } else {
    reason = `Experienced BEC ISE alumni in ${alumni.job_role} at ${alumni.company}`;
  }

  return {
    alumni,
    matchScore: finalScore,
    matchingSkills,
    matchingInterests,
    recommendationReason: reason,
  };
}

/**
 * Ranks all verified alumni mentors for a student profile (available mentors prioritized).
 */
export function rankMentorsForStudent(
  student: StudentProfile,
  allAlumni: (AlumniProfile & { profile: Profile })[]
): MentorMatchResult[] {
  return allAlumni
    .filter((a) => a.verification_status === 'approved')
    .map((alumni) => calculateMentorMatch(student, alumni))
    .sort((a, b) => {
      const availA = a.alumni.is_available_for_mentorship !== false ? 1 : 0;
      const availB = b.alumni.is_available_for_mentorship !== false ? 1 : 0;
      if (availA !== availB) return availB - availA;
      return b.matchScore - a.matchScore;
    });
}
