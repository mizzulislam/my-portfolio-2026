export const educationDeskAssets = {
  lightRoom: "/assets/creative-ledger/education/backdrop-light.webp?v=2",
  darkRoom: "/assets/creative-ledger/education/backdrop-dark.webp?v=2",
  desk: "/assets/creative-ledger/education/desk.webp?v=5",
  tabletop: "/assets/creative-ledger/education/desk-top-overlay.webp?v=4",
  drawer: "/assets/creative-ledger/education/drawer-open.webp?v=3",
  closedAlbum: "/assets/creative-ledger/certificates/album-closed.webp",
  openAlbum: "/assets/creative-ledger/certificates/album-open.webp",
};

export const educationBookPosition = "absolute left-1/2 z-25 -translate-x-1/2";
export const openEducationAlbumPosition = "absolute left-[2.5%] top-[-1%] z-[26] w-[38.5%]";

export function getEducationBookSizeClass(bookStyle?: "book" | "diploma") {
  return bookStyle === "diploma"
    ? "top-[44%] w-[38%] sm:w-[35%]"
    : "top-[42%] w-[27%] sm:w-[25%]";
}
