-- Novo status de evento: divulgado (aparece na home), mas ainda sem check-in
ALTER TYPE "EventStatus" ADD VALUE IF NOT EXISTS 'EM_BREVE';
