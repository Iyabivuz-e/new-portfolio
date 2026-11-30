import { blogPosts, events, projects, videos } from "@/content/site";

export const getFeaturedProjects = () => projects.filter((project) => project.featured).slice(0, 2);
export const getLatestPosts = () => [...blogPosts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 2);
export const getLatestVideos = () => [...videos].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 2);
export const getUpcomingEvents = () => events.filter((event) => event.kind === "upcoming").slice(0, 1);
export const getRecentEvents = () => events.filter((event) => event.kind === "past").slice(0, 1);
