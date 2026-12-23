"use client";
/**
 * Promptuary icon wrapper over IconPark (@icon-park/react, Apache-2.0).
 * Source: https://iconpark.oceanengine.com/home. Components import icons from
 * "@/icons" only, never from the icon library. Export names describe the
 * meaning (kept from the earlier icon set so call sites read the same).
 *
 * Size picks the style (brand rule): 16px and larger are multi-colour; smaller
 * icons are two-tone on light themes and filled on dark ones. The slot colours
 * (#0a0b01–04) map to --ip-* tokens in src/styles/promptuary.css and globals.css.
 */
import { createContext, createElement, useContext } from "react";
import type { CSSProperties } from "react";
import {
  ApplicationOne as ParkApplicationOne,
  ArrowDown as ParkArrowDown,
  ArrowRightUp as ParkArrowRightUp,
  ArrowUp as ParkArrowUp,
  Attention as ParkAttention,
  Book as ParkBook,
  Bookmark as ParkBookmark,
  BookmarkOne as ParkBookmarkOne,
  Calendar as ParkCalendar,
  Caution as ParkCaution,
  Check as ParkCheck,
  CheckOne as ParkCheckOne,
  Click as ParkClick,
  Clipboard as ParkClipboard,
  Close as ParkClose,
  CloudStorage as ParkCloudStorage,
  Command as ParkCommand,
  Computer as ParkComputer,
  Connection as ParkConnection,
  ConnectionPoint as ParkConnectionPoint,
  Copy as ParkCopy,
  CubeThree as ParkCubeThree,
  Data as ParkData,
  Delete as ParkDelete,
  Diamond as ParkDiamond,
  DocDetail as ParkDocDetail,
  Down as ParkDown,
  Download as ParkDownload,
  DownloadThree as ParkDownloadThree,
  Drag as ParkDrag,
  Edit as ParkEdit,
  Exchange as ParkExchange,
  FileAdditionOne as ParkFileAdditionOne,
  FileCabinet as ParkFileCabinet,
  FileCode as ParkFileCode,
  Focus as ParkFocus,
  FullScreen as ParkFullScreen,
  FullScreenOne as ParkFullScreenOne,
  GraphicDesign as ParkGraphicDesign,
  GraphicDesignTwo as ParkGraphicDesignTwo,
  GridNine as ParkGridNine,
  HardDisk as ParkHardDisk,
  Help as ParkHelp,
  History as ParkHistory,
  Info as ParkInfo,
  Keyboard as ParkKeyboard,
  Lightning as ParkLightning,
  LayoutFour as ParkLayoutFour,
  Left as ParkLeft,
  ListCheckbox as ParkListCheckbox,
  ListView as ParkListView,
  Loading as ParkLoading,
  Lock as ParkLock,
  Magic as ParkMagic,
  Magnet as ParkMagnet,
  MapDraw as ParkMapDraw,
  MenuFoldOne as ParkMenuFoldOne,
  MenuUnfoldOne as ParkMenuUnfoldOne,
  More as ParkMore,
  Mouse as ParkMouse,
  NetworkTree as ParkNetworkTree,
  Notepad as ParkNotepad,
  OrderedList as ParkOrderedList,
  Pause as ParkPause,
  Pencil as ParkPencil,
  Pic as ParkPic,
  Platte as ParkPlatte,
  Play as ParkPlay,
  Plus as ParkPlus,
  Projector as ParkProjector,
  Quote as ParkQuote,
  Refresh as ParkRefresh,
  Return as ParkReturn,
  Right as ParkRight,
  Round as ParkRound,
  Scan as ParkScan,
  ScreenshotOne as ParkScreenshotOne,
  Search as ParkSearch,
  SelectedFocus as ParkSelectedFocus,
  SettingTwo as ParkSettingTwo,
  SettingConfig as ParkSettingConfig,
  Shield as ParkShield,
  Square as ParkSquare,
  Star as ParkStar,
  Switch as ParkSwitch,
  Table as ParkTable,
  Tag as ParkTag,
  TagOne as ParkTagOne,
  Text as ParkText,
  Time as ParkTime,
  Undo as ParkUndo,
  Up as ParkUp,
  Upload as ParkUpload,
  Video as ParkVideo,
  ViewGridDetail as ParkViewGridDetail,
  Wind as ParkWind,
  ZoomIn as ParkZoomIn,
} from "@icon-park/react";

const SLOTS = ["#0a0b01", "#0a0b02", "#0a0b03", "#0a0b04"];
export const LARGE_ICON = 16;
/** "two-tone" on light themes, "filled" on dark ones. Studio provides it from the theme base. */
export const IconStyleContext = createContext<"two-tone" | "filled">("two-tone");

export type IconProps = {
  size?: number | string;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
  color?: string;
  fill?: string;
  /** Force a style; otherwise the size and theme pick it. */
  variant?: "outline" | "two-tone" | "filled" | "multi-color";
  "aria-hidden"?: boolean | "true" | "false";
  "aria-label"?: string;
};
export type Icon = (props: IconProps) => React.ReactElement;

function make(ParkIcon: React.ComponentType<Record<string, unknown>>, name: string): Icon {
  function IconComponent({ size = 16, strokeWidth, fill, variant, className, style, color, ...rest }: IconProps) {
    const small = useContext(IconStyleContext);
    const px = Number(size) || 16;
    let theme = variant ?? (px >= LARGE_ICON ? "multi-color" : small);
    if (fill && fill !== "none") theme = "filled";
    const label = rest["aria-label"];
    return createElement(ParkIcon, {
      theme,
      size: px,
      fill: SLOTS,
      strokeWidth: strokeWidth ? Math.max(2, Number(strokeWidth) * 2) : 4,
      className: ["ip", `ip-${theme}`, className].filter(Boolean).join(" "),
      style: color ? { ...style, color } : style,
      "aria-hidden": label ? undefined : true,
      ...(label ? { "aria-label": label, role: "img" } : {}),
    });
  }
  IconComponent.displayName = `Icon(${name})`;
  return IconComponent;
}

// Meaning → IconPark artwork. Fixed brand meanings: Sparkles = AI, Lock/Shield = private,
// Trash2 = delete, Settings = settings.
export const AlertCircle = make(ParkAttention as never, "AlertCircle");
export const AlertTriangle = make(ParkCaution as never, "AlertTriangle");
export const ArrowDown = make(ParkArrowDown as never, "ArrowDown");
export const ArrowLeftRight = make(ParkSwitch as never, "ArrowLeftRight");
export const ArrowUp = make(ParkArrowUp as never, "ArrowUp");
export const ArrowUpRight = make(ParkArrowRightUp as never, "ArrowUpRight");
export const Bookmark = make(ParkBookmark as never, "Bookmark");
export const BookmarkPlus = make(ParkBookmarkOne as never, "BookmarkPlus");
export const Boxes = make(ParkCubeThree as never, "Boxes");
export const CalendarRange = make(ParkCalendar as never, "CalendarRange");
export const Check = make(ParkCheck as never, "Check");
export const CheckCircle2 = make(ParkCheckOne as never, "CheckCircle2");
export const ChevronDown = make(ParkDown as never, "ChevronDown");
export const ChevronLeft = make(ParkLeft as never, "ChevronLeft");
export const ChevronRight = make(ParkRight as never, "ChevronRight");
export const ChevronUp = make(ParkUp as never, "ChevronUp");
export const Circle = make(ParkRound as never, "Circle");
export const ClipboardCopy = make(ParkClipboard as never, "ClipboardCopy");
export const Clock3 = make(ParkTime as never, "Clock3");
export const Cloud = make(ParkCloudStorage as never, "Cloud");
export const Command = make(ParkCommand as never, "Command");
export const Copy = make(ParkCopy as never, "Copy");
export const CornerDownLeft = make(ParkReturn as never, "CornerDownLeft");
export const Database = make(ParkData as never, "Database");
export const Diamond = make(ParkDiamond as never, "Diamond");
export const Download = make(ParkDownload as never, "Download");
export const FileCode2 = make(ParkFileCode as never, "FileCode2");
export const FileDown = make(ParkDownloadThree as never, "FileDown");
export const FileImage = make(ParkPic as never, "FileImage");
export const FileInput = make(ParkDocDetail as never, "FileInput");
export const FilePlus2 = make(ParkFileAdditionOne as never, "FilePlus2");
export const FileStack = make(ParkFileCabinet as never, "FileStack");
export const Focus = make(ParkFocus as never, "Focus");
export const Frame = make(ParkScreenshotOne as never, "Frame");
export const GitCommitHorizontal = make(ParkConnectionPoint as never, "GitCommitHorizontal");
export const Grid3x3 = make(ParkGridNine as never, "Grid3x3");
export const GripVertical = make(ParkDrag as never, "GripVertical");
export const HardDrive = make(ParkHardDisk as never, "HardDrive");
export const History = make(ParkHistory as never, "History");
export const Info = make(ParkInfo as never, "Info");
export const Keyboard = make(ParkKeyboard as never, "Keyboard");
export const LayoutGrid = make(ParkViewGridDetail as never, "LayoutGrid");
export const LayoutTemplate = make(ParkLayoutFour as never, "LayoutTemplate");
export const Library = make(ParkBook as never, "Library");
export const ListChecks = make(ParkListCheckbox as never, "ListChecks");
export const ListOrdered = make(ParkOrderedList as never, "ListOrdered");
export const Loader2 = make(ParkLoading as never, "Loader2");
export const Lock = make(ParkLock as never, "Lock");
export const Magnet = make(ParkMagnet as never, "Magnet");
export const Map = make(ParkMapDraw as never, "Map");
export const Maximize = make(ParkFullScreen as never, "Maximize");
export const Maximize2 = make(ParkFullScreenOne as never, "Maximize2");
export const MessageSquareQuote = make(ParkQuote as never, "MessageSquareQuote");
export const Monitor = make(ParkComputer as never, "Monitor");
export const MoreHorizontal = make(ParkMore as never, "MoreHorizontal");
export const MousePointerClick = make(ParkClick as never, "MousePointerClick");
export const Network = make(ParkNetworkTree as never, "Network");
export const Paintbrush = make(ParkGraphicDesign as never, "Paintbrush");
export const Palette = make(ParkPlatte as never, "Palette");
export const PanelLeft = make(ParkMenuUnfoldOne as never, "PanelLeft");
export const PanelLeftClose = make(ParkMenuFoldOne as never, "PanelLeftClose");
export const Pause = make(ParkPause as never, "Pause");
export const PenLine = make(ParkEdit as never, "PenLine");
export const PenTool = make(ParkPencil as never, "PenTool");
export const Play = make(ParkPlay as never, "Play");
export const Plus = make(ParkPlus as never, "Plus");
export const Pointer = make(ParkMouse as never, "Pointer");
export const Presentation = make(ParkProjector as never, "Presentation");
export const RefreshCw = make(ParkRefresh as never, "RefreshCw");
export const Replace = make(ParkExchange as never, "Replace");
export const RotateCcw = make(ParkUndo as never, "RotateCcw");
export const Rows3 = make(ParkListView as never, "Rows3");
export const ScanSearch = make(ParkScan as never, "ScanSearch");
export const Search = make(ParkSearch as never, "Search");
export const Settings = make(ParkSettingTwo as never, "Settings");
export const Shapes = make(ParkGraphicDesignTwo as never, "Shapes");
export const ShieldCheck = make(ParkShield as never, "ShieldCheck");
export const Sparkles = make(ParkMagic as never, "Sparkles");
export const Square = make(ParkSquare as never, "Square");
export const SquareDashed = make(ParkSelectedFocus as never, "SquareDashed");
export const Star = make(ParkStar as never, "Star");
export const StickyNote = make(ParkNotepad as never, "StickyNote");
export const Table2 = make(ParkTable as never, "Table2");
export const Tag = make(ParkTag as never, "Tag");
export const TagsIcon = make(ParkTagOne as never, "TagsIcon");
export const Trash2 = make(ParkDelete as never, "Trash2");
export const Type = make(ParkText as never, "Type");
export const Upload = make(ParkUpload as never, "Upload");
export const Workflow = make(ParkConnection as never, "Workflow");
export const X = make(ParkClose as never, "X");
export const ZoomIn = make(ParkZoomIn as never, "ZoomIn");
export const Wind = make(ParkWind as never, "Wind");
export const Video = make(ParkVideo as never, "Video");
export const LifeBuoy = make(ParkHelp as never, "LifeBuoy");
export const AppWindow = make(ParkApplicationOne as never, "AppWindow");
export const SlidersHorizontal = make(ParkSettingConfig as never, "SlidersHorizontal");
export const Zap = make(ParkLightning as never, "Zap");
