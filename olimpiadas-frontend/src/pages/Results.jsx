import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Divider,
  FormControl,
  FormErrorMessage,
  Heading,
  Input,
  InputGroup,
  InputLeftElement,
  Link,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { LuExternalLink, LuSearch } from 'react-icons/lu';
import { maskCPF } from '../utils/masks';
import {
  formatGrade,
  formatSchoolYear,
  maskSensitiveCPF,
  maskSensitiveEmail,
  maskSensitivePhone,
} from '../utils/resultFormatters';
import { useSearchResultByCpf } from '../hooks/useSearchResultByCpf';

const MotionContainer = motion(Container);
const MotionBox = motion(Box);

function ResultField({ label, children, fullWidth = false }) {
  return (
    <Box
      bg="gray.50"
      p={3.5}
      borderRadius="lg"
      border="1px solid"
      borderColor="gray.100"
      gridColumn={fullWidth ? { base: 'auto', sm: '1 / -1' } : 'auto'}
    >
      <Text
        fontSize="xs"
        fontWeight="bold"
        color="gray.500"
        textTransform="uppercase"
        letterSpacing="wide"
        mb={1}
      >
        {label}
      </Text>
      <Box fontSize={{ base: 'sm', md: 'md' }} fontWeight="semibold" color="gray.800" wordBreak="break-word">
        {children}
      </Box>
    </Box>
  );
}

export default function Results() {
  const [cpfInput, setCpfInput] = useState('');
  const [inputError, setInputError] = useState('');
  const { participant, notFound, isLoading, searchByCpf, resetResult } = useSearchResultByCpf();

  const handleCpfChange = (e) => {
    const formatted = maskCPF(e.target.value);
    setCpfInput(formatted);

    if (inputError) {
      setInputError('');
    }
    if (!formatted) {
      resetResult();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const digits = cpfInput.replace(/\D/g, '');
    if (digits.length !== 11) {
      setInputError('Digite um CPF completo com 11 dígitos.');
      resetResult();
      return;
    }

    setInputError('');
    const cpfToSearch = cpfInput;
    await searchByCpf(cpfToSearch);
    setCpfInput('');
  };

  const certificateUrl = participant?.certificate_url?.trim();

  return (
    <Box w="100%" py={{ base: 8, md: 14 }} px={{ base: 4, md: 6 }}>
      <MotionContainer
        maxW="container.md"
        bg="white"
        p={{ base: 5, md: 10 }}
        borderRadius="xl"
        boxShadow="sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <VStack spacing={6} align="stretch">
          <Box textAlign="center">
            <Heading as="h1" size={{ base: 'lg', md: 'xl' }} color="greenOlympics.600" mb={2}>
              Consulta de Resultados
            </Heading>
            <Text fontSize={{ base: 'sm', md: 'md' }} color="gray.600">
              Digite o seu CPF para consultar seus dados, nota e certificado de participação.
            </Text>
          </Box>

          <Divider borderColor="greenOlympics.200" />

          <Box as="form" onSubmit={handleSubmit} w="100%">
            <Stack direction={{ base: 'column', sm: 'row' }} spacing={3} align="flex-start">
              <FormControl isInvalid={!!inputError} flex={1}>
                <InputGroup size="lg">
                  <InputLeftElement pointerEvents="none" color="gray.400">
                    <LuSearch />
                  </InputLeftElement>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={cpfInput}
                    onChange={handleCpfChange}
                    placeholder="Digite aqui o seu CPF"
                    maxLength={14}
                    focusBorderColor="greenOlympics.500"
                    bg="gray.50"
                    aria-label="CPF"
                  />
                </InputGroup>
                <FormErrorMessage>{inputError}</FormErrorMessage>
              </FormControl>

              <Button
                type="submit"
                colorScheme="greenOlympics"
                size="lg"
                px={8}
                w={{ base: '100%', sm: 'auto' }}
                flexShrink={0}
                isLoading={isLoading}
                loadingText="Buscando..."
                boxShadow="sm"
              >
                Buscar
              </Button>
            </Stack>
          </Box>

          {notFound && (
            <MotionBox
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              bg="orange.50"
              border="1px solid"
              borderColor="orange.200"
              borderRadius="xl"
              p={6}
              textAlign="center"
            >
              <Text fontSize={{ base: 'md', md: 'lg' }} fontWeight="semibold" color="orange.800">
                CPF não cadastrado.
              </Text>
            </MotionBox>
          )}

          {participant && (
            <MotionBox
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              border="1px solid"
              borderColor="greenOlympics.200"
              borderRadius="xl"
              overflow="hidden"
              boxShadow="md"
              bg="white"
            >
              <Box
                bg="greenOlympics.600"
                color="white"
                px={{ base: 4, md: 6 }}
                py={4}
              >
                <Text
                  fontSize="xs"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  color="greenOlympics.100"
                  fontWeight="bold"
                >
                  Inscrito
                </Text>
                <Heading as="h2" size={{ base: 'md', md: 'lg' }} mt={0.5} wordBreak="break-word">
                  {participant.name}
                </Heading>
              </Box>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3.5} p={{ base: 4, md: 6 }}>
                <ResultField label="CPF">
                  {maskSensitiveCPF(participant.cpf) || 'Não informado'}
                </ResultField>

                <ResultField label="WhatsApp">
                  {maskSensitivePhone(participant.phone) || 'Não informado'}
                </ResultField>

                <ResultField label="Série">
                  {formatSchoolYear(participant.school_year)}
                </ResultField>

                <ResultField label="Nota">
                  <Text as="span" color="greenOlympics.700" fontWeight="bold">
                    {formatGrade(participant.grade)}
                  </Text>
                </ResultField>

                <ResultField label="E-mail" fullWidth>
                  {maskSensitiveEmail(participant.email) || 'Não informado'}
                </ResultField>

                <ResultField label="Escola" fullWidth>
                  {participant.schools?.name || 'Sem escola'}
                </ResultField>

                <ResultField label="Certificado" fullWidth>
                  {certificateUrl ? (
                    <Link
                      href={certificateUrl}
                      isExternal
                      color="greenOlympics.600"
                      fontWeight="bold"
                      textDecoration="underline"
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                      _hover={{ color: 'greenOlympics.700' }}
                    >
                      Link
                      <LuExternalLink size={16} />
                    </Link>
                  ) : (
                    <Text as="span" color="gray.500" fontWeight="medium">
                      indisponível
                    </Text>
                  )}
                </ResultField>
              </SimpleGrid>
            </MotionBox>
          )}
        </VStack>
      </MotionContainer>
    </Box>
  );
}
