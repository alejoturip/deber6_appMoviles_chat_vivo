import { User } from '../../domain/entities/User';
import { TypingRepository, TypingSession } from '../../domain/repositories/TypingRepository';
import { supabase } from './client';

interface TypingState {
  typing: boolean;
}

// "Escribiendo..." con Realtime Presence: cada participante publica su estado
// en el canal de la conversación y no se guarda nada en la base.
export class SupabaseTypingRepository implements TypingRepository {
  join(conversationId: string, me: User, onOtherTyping: (typing: boolean) => void): TypingSession {
    const channel = supabase.channel(`typing:${conversationId}`, {
      config: { presence: { key: me.id } },
    });
    let joined = false;
    let pending: boolean | null = null;

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<TypingState>();
        const otherTyping = Object.entries(state).some(
          ([userId, metas]) => userId !== me.id && metas.some((m) => m.typing),
        );
        onOtherTyping(otherTyping);
      })
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        joined = true;
        void channel.track({ typing: pending ?? false });
      });

    return {
      setTyping(typing) {
        if (!joined) {
          pending = typing;
          return;
        }
        void channel.track({ typing });
      },
      leave() {
        void supabase.removeChannel(channel);
      },
    };
  }
}
