import { useEffect, useState } from 'react';
import { ChakraProvider, Container } from '@chakra-ui/react';
import { MotionConfig } from 'framer-motion';
import { Router, useLocation } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import theme from './theme';
import { projects } from './data/projects';
import Header from './components/Header';
import ProjectGrid from './components/ProjectGrid';
import ProjectModal from './components/ProjectModal';

const siteTitle = 'Woodworks - Woodworking Portfolio';

export function AppContent() {
  const [location, setLocation] = useLocation();
  const [kind, setKind] = useState('all');
  const shownProjects = kind === 'all' ? projects : projects.filter((p) => p.kind === kind);

  const match = location.match(/^\/project\/([^/]+)/);
  const projectId = match ? match[1] : null;
  const selectedProject = projects.find((p) => p.id === projectId) || null;

  useEffect(() => {
    document.title = selectedProject ? `${selectedProject.title} · Woodworks` : siteTitle;
  }, [selectedProject]);

  return (
    <Container maxW="1200px" py={{ base: 4, md: 10 }} px={{ base: 4, md: 8 }}>
      <Header projects={projects} kind={kind} onKindChange={setKind} />
      <main>
        <ProjectGrid projects={shownProjects} />
      </main>
      <ProjectModal
        project={selectedProject}
        isOpen={!!selectedProject}
        onClose={() => setLocation('/')}
      />
    </Container>
  );
}

function App() {
  return (
    <ChakraProvider theme={theme}>
      <MotionConfig reducedMotion="user">
        <Router hook={useHashLocation}>
          <AppContent />
        </Router>
      </MotionConfig>
    </ChakraProvider>
  );
}

export default App;
