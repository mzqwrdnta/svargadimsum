export interface SocialLinkDestination {
  name: string;
  url: string;
}

export interface SocialLink {
  name: string;
  url: string;
  icon: string;
  color: string;
  destinations?: SocialLinkDestination[];
}
