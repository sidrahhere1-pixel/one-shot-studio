import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Message = Tables<"messages">;
export type MessageKind = "text" | "call" | "call_declined" | "call_ended";
const KEY = ["messages"] as const;

async function fetchMessages(): Promise<Message[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data.reverse();
}

function append(list: Message[] | undefined, row: Message) {
  const cur = list ?? [];
  return cur.some((m) => m.id === row.id) ? cur : [...cur, row];
}

/** The shared chat: loads the latest messages and keeps them live. */
export function useMessages(userId: string | undefined, name: string) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: fetchMessages, enabled: !!userId });

  useEffect(() => {
    if (!userId) return;
    let joined = false;
    const channel = supabase
      .channel(`messages-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        qc.setQueryData<Message[]>(KEY, (old) => append(old, payload.new as Message));
      })
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // Missed messages are not replayed after a reconnect.
        if (joined) void qc.invalidateQueries({ queryKey: KEY });
        joined = true;
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  const send = useMutation({
    mutationFn: async (input: { body: string; kind?: MessageKind }) => {
      if (!userId) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("messages")
        .insert({ sender_id: userId, sender_name: name, kind: input.kind ?? "text", body: input.body })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => qc.setQueryData<Message[]>(KEY, (old) => append(old, row)),
  });

  return { messages: query.data ?? [], loading: query.isLoading, send };
}
