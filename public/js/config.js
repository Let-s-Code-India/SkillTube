/*
 * Purpose: Expose public endpoints and publishable browser configuration.
 * Called by: the app entry point and related browser modules.
 * Security: Only publishable browser keys belong here; never put service-role credentials in this file.
 */
export const config = Object.freeze({
  supabaseUrl: "https://tdxzcpigazlzzbyoccwo.supabase.co",
  supabaseAnonKey: "sb_publishable_19_NEAah3imqX5-NnWde2w_NoNz_6bK",
  siteUrl: "https://skilltube.ayushgiri-ai-21.workers.dev",
  // Date of the Terms and Privacy Policy people accept (the "Last updated" date). Change it when they change
  // in a material way: everyone is then asked to accept again and the new version is recorded.
  termsVersion: "2026-12-21",
  // Public half of the Web Push key pair (the private half lives only in Supabase secrets).
  vapidPublicKey: "BPki8wf9-tNWsmiN0Q5wNsPUIRgOS2ljcguu10QotAHB-uH6qUK37_XKvGEenuPHknfOcanpI7-1rgtMMFBrWG0",
});
