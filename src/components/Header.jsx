import { Box, Button, ButtonGroup, Flex, Heading } from '@chakra-ui/react';
import { motion } from 'framer-motion';

const MotionFlex = motion.create(Flex);

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'wood', label: 'Wood' },
  { value: 'laser', label: 'Laser' },
];

export default function Header({ projects, kind, onKindChange }) {
  const countOf = (value) => (value === 'all' ? projects.length : projects.filter((p) => p.kind === value).length);

  return (
    <MotionFlex
      as="header"
      initial={{ opacity: 0.4, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      align="baseline"
      justify="space-between"
      wrap="wrap"
      columnGap={4}
      rowGap={4}
      borderBottom="1px solid"
      borderColor="line"
      pt={{ base: 4, md: 6 }}
      pb={{ base: 3, md: 4 }}
      mb={{ base: 8, md: 12 }}
    >
      <Heading
        as="h1"
        fontSize={{ base: '4xl', md: '6xl' }}
        fontWeight="600"
        letterSpacing="-0.015em"
        lineHeight="1"
        color="ink"
      >
        Woodworks
      </Heading>
      <ButtonGroup aria-label="Show projects" size="sm" variant="outline" isAttached>
        {KINDS.map(({ value, label }) => {
          const isChosen = value === kind;
          return (
            <Button
              key={value}
              aria-pressed={isChosen}
              onClick={() => onKindChange(value)}
              fontFamily="mono"
              fontSize="xs"
              fontWeight="500"
              textTransform="uppercase"
              letterSpacing="0.12em"
              borderRadius="2px"
              border="1px solid"
              borderColor={isChosen ? 'ink' : 'line'}
              zIndex={isChosen ? 1 : undefined}
              bg={isChosen ? 'ink' : 'transparent'}
              color={isChosen ? 'paper' : 'inkSoft'}
              _hover={{ bg: isChosen ? 'ink' : 'line' }}
              _active={{ bg: isChosen ? 'ink' : 'line' }}
            >
              {label}
              <Box as="span" ml={2} opacity={0.6}>
                {countOf(value)}
              </Box>
            </Button>
          );
        })}
      </ButtonGroup>
    </MotionFlex>
  );
}
