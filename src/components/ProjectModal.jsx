import { useState, useEffect, useEffectEvent, useRef, Suspense, lazy } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  Image,
  Text,
  Box,
  Flex,
  Grid,
  HStack,
  Button,
  CloseButton,
  IconButton,
  useBreakpointValue,
  useToast,
} from '@chakra-ui/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRoute, useLocation } from 'wouter';
import ProjectTags from './ProjectTags';
import LoadingMessage from './LoadingMessage';
import { groupPhotos, phaseOf } from './photoGroups';

let modelViewerModule;
const loadModelViewer = () => (modelViewerModule ??= import('./ModelViewer'));
const ModelViewer = lazy(loadModelViewer);

const MotionBox = motion.create(Box);

const SWIPE_DISTANCE = 60;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

const iconProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const Icon3D = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...iconProps}>
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const ZoomInIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...iconProps}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="11" y1="8" x2="11" y2="14" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

const ZoomOutIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...iconProps}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

const InfoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...iconProps}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...iconProps}>
    <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
    <polyline points="16 6 12 2 8 6" />
    <line x1="12" y1="2" x2="12" y2="15" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...iconProps}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" {...iconProps}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const smallCaps = {
  fontFamily: 'mono',
  fontSize: { base: '2xs', md: 'xs' },
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'night.inkSoft',
  whiteSpace: 'nowrap',
};

function Caption({ phase, children }) {
  return (
    <Box aria-hidden="true" flexShrink={0} w="100%" px={3} pt={2} textAlign="center">
      {phase && (
        <Text {...smallCaps} mb={0.5}>
          {phase}
        </Text>
      )}
      <Text fontSize="sm" lineHeight="1.4" color="night.inkSoft" noOfLines={2}>
        {children}
      </Text>
    </Box>
  );
}

const focusRing = { outline: '3px solid', outlineColor: 'accent.ring', outlineOffset: '2px' };

function StepButton({ side, label, icon, onClick }) {
  return (
    <IconButton
      variant="onDark"
      isRound
      size="lg"
      icon={icon}
      aria-label={label}
      onClick={onClick}
      position="absolute"
      top="50%"
      transform="translateY(-50%)"
      {...{ [side]: 4 }}
      zIndex={5}
      bg="rgba(21, 19, 15, 0.7)"
      _hover={{ bg: 'night.hover' }}
      _focusVisible={focusRing}
    />
  );
}

function StripThumb({ image, index, imageCount, isSelected, onSelect }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!isSelected) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    buttonRef.current.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [isSelected]);

  return (
    <Box as="li" flexShrink={0}>
      <Box
        ref={buttonRef}
        as="button"
        type="button"
        display="block"
        w="56px"
        h="56px"
        borderRadius="4px"
        overflow="hidden"
        position="relative"
        border="2px solid"
        borderColor={isSelected ? 'accent.rule' : 'transparent'}
        boxShadow={isSelected ? '0 0 0 2px rgba(183, 121, 31, 0.35)' : 'none'}
        opacity={isSelected ? 1 : 0.45}
        transition="opacity 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease"
        _hover={{ opacity: 1 }}
        _focusVisible={{ ...focusRing, opacity: 1 }}
        onClick={onSelect}
        aria-label={`${image.is3D ? '3D model' : 'Photo'} ${index + 1} of ${imageCount}: ${image.alt}`}
        aria-current={isSelected ? 'true' : undefined}
        bg="night.raised"
        backgroundImage={image.blur ? `url(${image.blur})` : undefined}
        backgroundSize="cover"
        backgroundPosition="center"
      >
        <Image src={image.thumb} alt="" w="100%" h="100%" objectFit="cover" />
        {image.is3D && (
          <Box
            position="absolute"
            bottom="2px"
            right="2px"
            bg="rgba(0, 0, 0, 0.6)"
            p="2px"
            borderRadius="3px"
            color="white"
          >
            <Icon3D />
          </Box>
        )}
      </Box>
    </Box>
  );
}

function ProjectDetails({ project }) {
  return (
    <>
      <ProjectTags
        tone="dark"
        size="md"
        materials={project.materials}
        techniques={project.techniques}
      />

      <Box w="32px" h="2px" bg="accent.rule" my={6} />

      <Text fontSize="md" lineHeight="1.75" maxW="62ch">
        {project.description}
      </Text>
    </>
  );
}

export default function ProjectModal({ project, isOpen, onClose }) {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute('/project/:id/image/:index');
  const toast = useToast();
  const isDesktop = useBreakpointValue({ base: false, md: true });

  const titleRef = useRef(null);
  const detailsToggleRef = useRef(null);
  const swipeStartX = useRef(null);

  const [detailsChoice, setDetailsChoice] = useState(null);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setDetailsChoice(null);
  }
  const showDetails = detailsChoice ?? !!isDesktop;
  const detailsSheetOpen = showDetails && !isDesktop;

  const [prevProject, setPrevProject] = useState(project);
  useEffect(() => {
    if (project) setPrevProject(project);
  }, [project]);
  const activeProject = project || prevProject;

  const imageCount = activeProject?.images.length ?? 0;
  const routeIndex = match && params.index ? parseInt(params.index, 10) - 1 : 0;
  const selectedIndex = Math.max(0, Math.min(routeIndex, imageCount - 1));
  const currentImage = activeProject?.images[selectedIndex];
  const photoGroups = activeProject ? groupPhotos(activeProject.images) : [];
  const currentPhase = photoGroups.length > 1 && currentImage ? phaseOf(currentImage) : null;
  const imageKey = currentImage ? currentImage.url || currentImage.full : null;
  const showStepButtons = isDesktop || currentImage?.is3D;

  const [loadedModels, setLoadedModels] = useState(() => new Set());
  const isShown = (image, index) => !image.is3D || loadedModels.has(image.url) || index === selectedIndex;
  const stripGroups = photoGroups
    .map((group) => ({ ...group, items: group.items.filter(({ image, index }) => isShown(image, index)) }))
    .filter((group) => group.items.length > 0);
  const shownIndexes = stripGroups.flatMap((group) => group.items.map(({ index }) => index));
  const previousIndex = shownIndexes[shownIndexes.indexOf(selectedIndex) - 1];
  const nextIndex = shownIndexes[shownIndexes.indexOf(selectedIndex) + 1];

  const [loadedKey, setLoadedKey] = useState(null);
  const [zoom, setZoom] = useState({ key: null, level: 1 });
  const imageLoaded = loadedKey === imageKey;
  const zoomLevel = zoom.key === imageKey ? zoom.level : 1;
  const changeZoom = (delta) =>
    setZoom({ key: imageKey, level: Math.min(MAX_ZOOM, Math.max(1, zoomLevel + delta)) });

  const showImage = (index) => {
    if (!project || index === undefined || index === selectedIndex) return;
    const path = index === 0 ? `/project/${project.id}` : `/project/${project.id}/image/${index + 1}`;
    setLocation(path, { replace: true });
  };

  const onArrowKey = useEffectEvent((event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowRight') showImage(nextIndex);
    if (event.key === 'ArrowLeft') showImage(previousIndex);
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => onArrowKey(event);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeProject && activeProject.images) {
      activeProject.images.forEach((img) => {
        if (img.is3D) {
          loadModelViewer()
            .then(({ preloadModel }) => preloadModel(img.url))
            .then(() => setLoadedModels((urls) => new Set(urls).add(img.url)));
        } else if (img.full) {
          const image = new window.Image();
          image.src = img.full;
        }
      });
    }
  }, [isOpen, activeProject]);

  const share = async () => {
    const url = new URL(`${import.meta.env.BASE_URL}p/${activeProject.id}/${currentImage.key}/`, window.location.origin).toString();
    const title = `${activeProject.title} · Woodworks`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: 'Link copied',
        description: currentImage.is3D ? 'It opens on this 3D model.' : 'It opens on this photo.',
        status: 'success',
        duration: 3000,
        position: 'bottom',
      });
    } catch {
      toast({
        title: "Couldn't copy the link",
        description: url,
        status: 'error',
        duration: 8000,
        position: 'bottom',
      });
    }
  };

  const onSwipeStart = (event) => {
    const isPageZoomed = (window.visualViewport?.scale ?? 1) > 1;
    swipeStartX.current = event.touches.length === 1 && !isPageZoomed ? event.touches[0].clientX : null;
  };

  const onSwipeMove = (event) => {
    if (event.touches.length > 1) swipeStartX.current = null;
  };

  const onSwipeEnd = (event) => {
    if (swipeStartX.current === null || zoomLevel > 1) return;
    const distance = event.changedTouches[0].clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (distance < -SWIPE_DISTANCE) showImage(nextIndex);
    else if (distance > SWIPE_DISTANCE) showImage(previousIndex);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="full"
      allowPinchZoom
      initialFocusRef={titleRef}
      closeOnEsc={!detailsSheetOpen}
      onEsc={detailsSheetOpen ? () => setDetailsChoice(false) : undefined}
    >
      <ModalOverlay bg="night.bg" />
      <ModalContent bg="night.bg" color="night.ink" borderRadius={0} m={0} h="100dvh" overflow="hidden">
        <ModalCloseButton
          size="lg"
          zIndex={20}
          top={3}
          right={3}
          borderRadius="full"
          bg="rgba(21, 19, 15, 0.7)"
          color="night.ink"
          _hover={{ bg: 'night.hover' }}
        />

        {activeProject && currentImage && (
          <>
            <ModalHeader
              ref={titleRef}
              as="h2"
              tabIndex={-1}
              position="absolute"
              top={3}
              left={3}
              zIndex={20}
              p={0}
              maxW="calc(100% - 88px)"
              _focus={{ outline: 'none' }}
            >
              <Button
                ref={detailsToggleRef}
                variant="onDark"
                borderRadius="full"
                bg="rgba(21, 19, 15, 0.7)"
                maxW="100%"
                rightIcon={<InfoIcon />}
                onClick={() => setDetailsChoice(!showDetails)}
                aria-expanded={showDetails}
                aria-controls="project-details"
                fontFamily="heading"
                fontSize="md"
                fontWeight="600"
              >
                <Box as="span" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
                  {activeProject.title}
                </Box>
              </Button>
            </ModalHeader>

            <Grid
              h="100%"
              templateColumns={showDetails && isDesktop ? 'minmax(0, 1fr) 380px' : 'minmax(0, 1fr)'}
              templateRows="minmax(0, 1fr) auto"
              templateAreas={showDetails && isDesktop ? `"media details" "strip details"` : `"media" "strip"`}
            >
              <Box
                gridArea="media"
                position="relative"
                overflow="hidden"
                minH={0}
              >
                {currentImage.is3D ? (
                  <Flex direction="column" position="absolute" inset={0}>
                    <Box position="relative" flex="1" minH={0}>
                      <Suspense fallback={<LoadingMessage>Loading 3D viewer</LoadingMessage>}>
                        <ModelViewer key={currentImage.url} url={currentImage.url} alt={currentImage.alt} />
                      </Suspense>
                    </Box>
                    <Caption phase={currentPhase}>{currentImage.alt}</Caption>
                  </Flex>
                ) : (
                  <>
                    {currentImage.blur && (
                      <Image
                        src={currentImage.blur}
                        alt=""
                        aria-hidden="true"
                        position="absolute"
                        inset={0}
                        w="100%"
                        h="100%"
                        objectFit="contain"
                        filter="blur(20px)"
                        opacity={imageLoaded ? 0 : 0.5}
                        transition="opacity 0.4s ease"
                        pointerEvents="none"
                      />
                    )}
                    <AnimatePresence mode="wait" initial={false}>
                      <MotionBox
                        key={imageKey}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: imageLoaded ? 1 : 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        onTouchStart={onSwipeStart}
                        onTouchMove={onSwipeMove}
                        onTouchEnd={onSwipeEnd}
                        position="absolute"
                        inset={0}
                        p={{ base: 0, md: 4 }}
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        justifyContent="center"
                      >
                        <MotionBox
                          key={zoomLevel > 1 ? 'zoomed' : 'fit'}
                          drag={zoomLevel > 1}
                          dragConstraints={{ left: -300, right: 300, top: -300, bottom: 300 }}
                          dragElastic={0.1}
                          animate={{ scale: zoomLevel }}
                          transition={{ duration: 0.3 }}
                          style={{ cursor: zoomLevel > 1 ? 'grab' : 'default' }}
                          flex="0 1 auto"
                          minH={0}
                          w="100%"
                          display="flex"
                        >
                          <Image
                            src={currentImage.full}
                            alt={currentImage.alt}
                            w="100%"
                            h="100%"
                            objectFit="contain"
                            draggable={false}
                            onLoad={() => setLoadedKey(imageKey)}
                            pointerEvents="none"
                          />
                        </MotionBox>
                        <Caption phase={currentPhase}>{currentImage.alt}</Caption>
                      </MotionBox>
                    </AnimatePresence>
                  </>
                )}

                {showStepButtons && previousIndex !== undefined && (
                  <StepButton
                    side="left"
                    label="Previous photo"
                    icon={<ChevronLeftIcon />}
                    onClick={() => showImage(previousIndex)}
                  />
                )}
                {showStepButtons && nextIndex !== undefined && (
                  <StepButton
                    side="right"
                    label="Next photo"
                    icon={<ChevronRightIcon />}
                    onClick={() => showImage(nextIndex)}
                  />
                )}

                <AnimatePresence>
                  {detailsSheetOpen && (
                    <MotionBox
                      id="project-details"
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                      position="absolute"
                      left={0}
                      right={0}
                      bottom={0}
                      maxH="60%"
                      overflowY="auto"
                      zIndex={10}
                      bg="night.panel"
                      borderTopRadius="16px"
                      borderTop="1px solid"
                      borderColor="night.line"
                      px={5}
                      pt={3}
                      pb={6}
                    >
                      <Flex justify="flex-end" mr={-2}>
                        <CloseButton
                          aria-label="Hide details"
                          borderRadius="full"
                          color="night.ink"
                          _hover={{ bg: 'night.hover' }}
                          _focusVisible={focusRing}
                          onClick={() => {
                            setDetailsChoice(false);
                            detailsToggleRef.current.focus();
                          }}
                        />
                      </Flex>
                      <ProjectDetails project={activeProject} />
                    </MotionBox>
                  )}
                </AnimatePresence>
              </Box>

              <Flex
                gridArea="strip"
                align="center"
                gap={3}
                px={{ base: 3, md: 6 }}
                py={3}
                borderTop="1px solid"
                borderColor="night.line"
              >
                <HStack
                  as="ul"
                  listStyleType="none"
                  aria-label="Photos and 3D models"
                  spacing={0}
                  align="flex-end"
                  flex="1"
                  minW={0}
                  overflowX="auto"
                  p="4px"
                  sx={{ scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}
                >
                  {stripGroups.map((group, groupIndex) => (
                    <Flex
                      as="li"
                      key={group.label ?? 'all'}
                      direction="column"
                      gap={1}
                      flexShrink={0}
                      {...(groupIndex > 0 && { ml: 3, pl: 3, borderLeft: '1px solid', borderColor: 'night.line' })}
                    >
                      {group.label && (
                        <Text aria-hidden="true" {...smallCaps}>
                          {group.label}
                        </Text>
                      )}
                      <HStack as="ul" listStyleType="none" spacing={2} aria-label={group.label ?? undefined}>
                        {group.items.map(({ image, index }) => (
                          <StripThumb
                            key={image.url || image.full}
                            image={image}
                            index={index}
                            imageCount={imageCount}
                            isSelected={index === selectedIndex}
                            onSelect={() => showImage(index)}
                          />
                        ))}
                      </HStack>
                    </Flex>
                  ))}
                </HStack>

                <HStack spacing={2} flexShrink={0}>
                  {isDesktop && !currentImage.is3D && (
                    <>
                      <IconButton
                        variant="onDark"
                        isRound
                        icon={<ZoomOutIcon />}
                        aria-label="Zoom out"
                        onClick={() => changeZoom(-ZOOM_STEP)}
                        isDisabled={zoomLevel === 1}
                      />
                      <IconButton
                        variant="onDark"
                        isRound
                        icon={<ZoomInIcon />}
                        aria-label="Zoom in"
                        onClick={() => changeZoom(ZOOM_STEP)}
                        isDisabled={zoomLevel >= MAX_ZOOM}
                      />
                    </>
                  )}
                  <Button variant="onDark" borderRadius="full" leftIcon={<ShareIcon />} onClick={share}>
                    Share
                  </Button>
                </HStack>
              </Flex>

              {showDetails && isDesktop && (
                <MotionBox
                  id="project-details"
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25 }}
                  gridArea="details"
                  bg="night.panel"
                  borderLeft="1px solid"
                  borderColor="night.line"
                  overflowY="auto"
                  px={8}
                  pt={20}
                  pb={8}
                >
                  <ProjectDetails project={activeProject} />
                </MotionBox>
              )}
            </Grid>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
