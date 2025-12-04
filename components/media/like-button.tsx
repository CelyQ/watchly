"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

interface LikeButtonProps {
  imdbId: string;
  mediaType: "movie" | "tv";
  className?: string;
  initialLiked?: boolean; // Server-side fetched liked status
}

export function LikeButton({ imdbId, mediaType, className, initialLiked }: LikeButtonProps) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [isToggling, setIsToggling] = useState(false);

  // Use initialLiked immediately via useState - renders synchronously without waiting
  const [isLiked, setIsLiked] = useState(initialLiked ?? false);

  // Check if the media is liked (only fetch if we don't have initialLiked)
  const { data: isLikedData, isLoading } = useQuery({
    queryKey: ["likeStatus", imdbId],
    queryFn: async () => {
      const response = await api.likes.check.get({
        query: { imdbId },
      });
      if (response.error) {
        return { liked: false };
      }
      return response.data || { liked: false };
    },
    enabled: !!session?.user && initialLiked === undefined, // Only fetch if we don't have initialLiked
    ...(initialLiked !== undefined ? { initialData: { liked: initialLiked } } : {}),
  });

  // Sync state with query data if initialLiked wasn't provided
  useEffect(() => {
    if (initialLiked === undefined && isLikedData?.liked !== undefined) {
      setIsLiked(isLikedData.liked);
    }
  }, [initialLiked, isLikedData?.liked]);

  // Toggle like mutation
  const toggleLikeMutation = useMutation({
    mutationFn: async () => {
      const response = await api.likes.toggle.post({
        imdbId,
        mediaType,
      });
      if (response.error) {
        throw new Error("Failed to toggle like");
      }
      return response.data;
    },
    onMutate: async () => {
      setIsToggling(true);
      // Optimistically update local state immediately
      setIsLiked(!isLiked);

      // Cancel any outgoing queries
      await queryClient.cancelQueries({ queryKey: ["likeStatus", imdbId] });
      await queryClient.cancelQueries({ queryKey: ["likes"] });

      // Store previous states for rollback
      const previousStatus = queryClient.getQueryData(["likeStatus", imdbId]);
      const previousLikes = queryClient.getQueryData(["likes"]);
      const previousIsLiked = isLiked;

      // Optimistically update like status
      queryClient.setQueryData(["likeStatus", imdbId], { liked: !isLiked });

      // Optimistically update likes list - remove if unliking, add if liking
      if (!isLiked) {
        // Adding a like - we'll let the server response handle this
        // since we don't have the full media details here
      } else {
        // Removing a like - optimistically remove from list immediately
        queryClient.setQueryData(["likes"], (old: { likes: any[] } | undefined) => {
          if (!old?.likes) return old;
          return {
            likes: old.likes.filter(like => like.imdbId !== imdbId),
          };
        });
      }

      return { previousStatus, previousLikes, previousIsLiked };
    },
    onError: (error, variables, context) => {
      // Revert optimistic updates on error
      if (context?.previousIsLiked !== undefined) {
        setIsLiked(context.previousIsLiked);
      }
      if (context?.previousStatus) {
        queryClient.setQueryData(["likeStatus", imdbId], context.previousStatus);
      }
      if (context?.previousLikes) {
        queryClient.setQueryData(["likes"], context.previousLikes);
      }
      toast.error(error instanceof Error ? error.message : "Failed to update like");
    },
    onSuccess: data => {
      setIsLiked(data.liked);
      queryClient.setQueryData(["likeStatus", imdbId], { liked: data.liked });

      // If unliked, ensure it's removed from the list (already done optimistically)
      // If liked, invalidate to refetch and add it back with full details
      if (data.liked) {
        queryClient.invalidateQueries({ queryKey: ["likes"] });
        toast.success("Added to liked");
      } else {
        // Already removed optimistically, just confirm
        toast.success("Removed from liked");
      }
    },
    onSettled: () => {
      setIsToggling(false);
    },
  });

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!session?.user) {
      toast.error("Please sign in to like media");
      return;
    }
    toggleLikeMutation.mutate();
  };

  // Don't show loading state if we have initialLiked - show immediately
  const showLoading = initialLiked === undefined && isLoading;

  // Render button immediately - don't wait for session check if we have initialLiked
  // Session check will happen in handleClick
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={handleClick}
          disabled={showLoading || isToggling}
          className={`p-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className || ""}`}
          aria-label={isLiked ? "Unlike" : "Like"}
        >
          <Heart
            className={`h-5 w-5 ${isLiked ? "fill-red-500 text-red-500" : "text-muted-foreground hover:text-foreground"}`}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Like</p>
      </TooltipContent>
    </Tooltip>
  );
}
