import React from 'react';
import { Hero } from './Hero';
import { StatsSection } from './StatsSection';
import { AboutSection } from './AboutSection';
import { ObjectivesSection } from './ObjectivesSection';
import { HowItWorks } from './HowItWorks';
import { BenefitsSection } from './BenefitsSection';
import { DepartmentEcosystem } from './DepartmentEcosystem';
import { FeaturedMentors } from './FeaturedMentors';
import { ContactSection } from './ContactSection';
import { RegistrationPortalsCard } from '../common/RegistrationPortalsCard';
import { AlumniProfile, Profile } from '../../types/database';

interface LandingPageProps {
  onExploreMentors: () => void;
  onGetStarted: () => void;
  onSelectMentor: (mentor: AlumniProfile & { profile: Profile }) => void;
  onOpenStudentRegister: () => void;
  onOpenAlumniRegister: () => void;
  onOpenFacultyRegister: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreMentors,
  onGetStarted,
  onSelectMentor,
  onOpenStudentRegister,
  onOpenAlumniRegister,
  onOpenFacultyRegister,
}) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Hero
        onExploreMentors={onExploreMentors}
        onGetStarted={onGetStarted}
        onOpenHowItWorks={() => {
          const el = document.getElementById('how-it-works');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <RegistrationPortalsCard
        onOpenStudentRegister={onOpenStudentRegister}
        onOpenAlumniRegister={onOpenAlumniRegister}
        onOpenFacultyRegister={onOpenFacultyRegister}
      />

      <StatsSection />

      <AboutSection />

      <ObjectivesSection />

      <HowItWorks />

      <FeaturedMentors
        onSelectMentor={onSelectMentor}
        onExploreAll={onExploreMentors}
        onRegisterAlumni={onOpenAlumniRegister}
      />

      <BenefitsSection />

      <DepartmentEcosystem />

      <ContactSection />
    </div>
  );
};
