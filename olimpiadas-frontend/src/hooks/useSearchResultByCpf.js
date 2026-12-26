import { useState, useCallback } from 'react';
import { useToast } from '@chakra-ui/react';
import { supabase } from '../utils/supabase';
import { maskCPF } from '../utils/masks';

export const useSearchResultByCpf = () => {
  const [participant, setParticipant] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const searchByCpf = useCallback(async (rawCpf) => {
    const formattedCpf = maskCPF(rawCpf);

    setIsLoading(true);
    setNotFound(false);
    setParticipant(null);

    try {
      const { data, error } = await supabase
        .from('participants')
        .select('name, cpf, phone, school_year, email, grade, certificate_url, schools(name)')
        .eq('cpf', formattedCpf)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        setNotFound(true);
        return;
      }

      setParticipant(data);
    } catch (error) {
      console.error('Erro ao buscar resultado por CPF:', error);
      toast({
        title: 'Erro ao consultar resultado',
        description: 'Não foi possível realizar a busca no momento. Tente novamente.',
        status: 'error',
        duration: 5000,
        isClosable: true,
        position: 'top',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const resetResult = useCallback(() => {
    setParticipant(null);
    setNotFound(false);
  }, []);

  return {
    participant,
    notFound,
    isLoading,
    searchByCpf,
    resetResult,
  };
};
