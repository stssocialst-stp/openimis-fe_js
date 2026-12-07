import { createTheme } from "@material-ui/core/styles";
import { alpha } from "@material-ui/core/styles/colorManipulator";

const defaultColors = {
  primaryColor: "#162c28",
  errorColor: "#DC2626",
  whiteColor: "#fff",
  fontColor: "#111827",
  backgroundColor: "#FFFFFF",
  backgroundLightColor: "#F7F8FA",
  headerColor: "#FFFFFF",
  greyColor: "#6B7280",
  selectedTableRowColor: "rgba(15, 118, 110, 0.08)",
  hoveredTableRowColor: "rgba(15, 118, 110, 0.04)",
  toggledButtonColor: "#999999",
  lockedBackgroundPattern:
    "repeating-linear-gradient(45deg, #D3D3D3 1px, #D3D3D3 1px, #fff 10px, #fff 10px)",
};

const createAppTheme = (colorOverrides = {}) => {
  const {
    primaryColor,
    errorColor,
    whiteColor,
    fontColor,
    backgroundColor,
    backgroundLightColor,
    headerColor,
    greyColor,
    selectedTableRowColor,
    hoveredTableRowColor,
    toggledButtonColor,
    lockedBackgroundPattern,
  } = { ...defaultColors, ...colorOverrides };
  return createTheme({
    spacing: 4,
    props: {
      MuiTextField: {
        variant: "outlined",
        size: "small",
      },
    },
    overrides: {
      MuiInputBase: {
        input: {
          "&.Mui-disabled": {
            color: fontColor,
            WebkitTextFillColor: fontColor,
          },
        },
      },
      MuiInputLabel: {
        root: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
      },
      MuiSelect: {
        select: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
        icon: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
      },
      MuiFormLabel: {
        root: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
      },
      MuiFormControlLabel: {
        label: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
      },
      MuiFormHelperText: {
        root: {
          "&.Mui-disabled": {
            color: fontColor,
          },
        },
      },
      MuiButton: {
        root: {
          textTransform: "none",
          borderRadius: 6,
          boxShadow: "none",
          "&:hover": {
            boxShadow: "none",
          },
        },
      },
      MuiPaper: {
        rounded: {
          borderRadius: 8,
        },
        elevation1: {
          boxShadow: "none",
          border: "1px solid #E5E7EB",
        },
      },
      MuiTableRow: {
        root: {
          height: 44,
          "&$selected": {
            backgroundColor: selectedTableRowColor,
          },
          "&:hover": {
            backgroundColor: "#F3F4F6",
          },
        },
        head: {
          height: 44,
          backgroundColor: "#F9FAFB",
        },
      },
      MuiTableCell: {
        root: {
          fontSize: 13,
          padding: "8px 12px",
        },
        head: {
          backgroundColor: "#F9FAFB",
          fontSize: 12,
          fontWeight: 600,
          color: "#6B7280",
        },
      },
      MuiTableSortLabel: {
        icon: {
          opacity: 0,
          transition: "opacity 0.15s ease",
        },
        root: {
          "&:hover $icon": {
            opacity: 0.6,
          },
        },
        active: {
          "& $icon": {
            opacity: 1,
          },
        },
      },
      MuiChip: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
        },
      },
      MuiTab: {
        root: {
          textTransform: "none",
          fontWeight: 500,
        },
      },
      MuiAccordion: {
        root: {
          boxShadow: "none",
          border: "1px solid #E5E7EB",
          "&:before": {
            display: "none",
          },
        },
      },
      MuiFab: {
        root: {
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.12)",
        },
      },
      MuiListItem: {
        root: {
          borderRadius: 6,
          "&$selected, &$selected:hover": {
            backgroundColor: "rgba(22, 44, 40, 0.12)",
            fontWeight: 600,
          },
        },
      },
    },
    typography: {
      fontFamily: "Inter, Rubik, -apple-system, BlinkMacSystemFont, sans-serif",
      fontSize: 14,
    },
    palette: {
      background: {
        default: "#F7F8FA",
        paper: "#FFFFFF",
      },
      primary: { main: primaryColor },
      secondary: { main: whiteColor },
      error: { main: errorColor },
      text: {
        primary: fontColor,
        secondary: fontColor,
        second: whiteColor,
        error: errorColor,
      },
      toggledButton: toggledButtonColor,
    },
    typography: {
      useNextVariants: true,
      fontFamily: ["Rubik", "Roboto", '"Helvetica Neue"', "sans-serif"].join(","),
      fontSize: 14,
      fontWeightRegular: 300,
      fontWeightMedium: 400,
      title: {
        fontSize: 20,
        fontWeight: 300,
      },
      label: {
        color: greyColor,
      },
    },
    jrnlDrawer: {
      open: {
        width: 500,
      },
      close: {
        width: 80,
      },
      itemDetail: {
        marginLeft: 8,
      },
      iconSize: 24,
    },
    menu: {
      variant: "Drawer",
      drawer: {
        width: 300,
        fontSize: 16,
        fontWeight: 400,
        backgroundColor: primaryColor,
      },
      appBar: {
        fontSize: 16,
      },
    },
    page: {
      padding: 16,
      locked: {
        background: lockedBackgroundPattern,
      },
    },
    paper: {
      paper: {
        margin: 10,
        backgroundColor: backgroundColor,
      },
      header: {
        color: primaryColor,
        backgroundColor: headerColor,
      },
      message: {
        backgroundColor: headerColor,
      },
      title: {
        padding: 10,
        fontSize: 24,
        color: primaryColor,
        backgroundColor: headerColor,
      },
      action: {
        padding: 5,
      },
      divider: {
        padding: 0,
        margin: 0,
      },
      body: {
        marginTop: 10,
        backgroundColor: backgroundLightColor,
      },
      item: {
        padding: 10,
      },
    },
    table: {
      backgroundColor: backgroundLightColor,
      title: {
        padding: 10,
        fontWeight: 500,
        color: primaryColor,
        backgroundColor: backgroundColor,
      },
      header: {
        color: primaryColor,
      },
      headerAction: {
        padding: 5,
      },
      row: {
        color: primaryColor,
        align: "center",
        "&:hover": {
          background: hoveredTableRowColor + " !important",
        },
      },
      cell: {
        padding: 5,
      },
      lockedRow: {
        background: lockedBackgroundPattern,
      },
      lockedCell: {},
      highlightedRow: {},
      highlightedCell: {
        fontWeight: 500,
        align: "center",
      },
      secondaryHighlightedRow: {
        backgroundColor: "#cbedf2",
      },
      secondaryHighlightedCell: {},
      highlightedAltRow: {},
      highlightedAltCell: {
        fontStyle: "italic",
        align: "center",
      },
      disabledRow: {},
      disabledCell: {
        color: greyColor,
        align: "center",
      },
      footer: {
        color: primaryColor,
      },
      pager: {
        color: primaryColor,
      },
    },
    form: {
      spacing: 10,
    },
    formTable: {
      table: {
        color: primaryColor,
      },
      actions: {
        color: primaryColor,
      },
      header: {
        color: primaryColor,
        align: "center",
      },
    },
    dialog: {
      title: {
        fontWeight: 500,
        color: greyColor,
      },
      content: {
        padding: 0,
      },
      primaryButton: {
        backgroundColor: primaryColor,
        color: whiteColor,
        fontWeight: "bold",
        "&:hover": {
          backgroundColor: alpha(primaryColor, 0.5),
          color: primaryColor,
        },
      },
      secondaryButton: {},
    },
    tooltipContainer: {
      position: "fixed",
      bottom: 15,
      right: 8,
      zIndex: 2000,
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-end",
    },
    flexTooltip: {
      marginBottom: 5,
    },
    fab: {
      position: "fixed",
      bottom: 20,
      right: 8,
      zIndex: 2000,
    },
    fakeInput: {},
    bigAvatar: {
      width: 160,
      height: 160,
    },
    buttonContainer: {
      horizontal: {
        display: "flex",
        flexWrap: "nowrap",
        overflowX: "auto",
        justifyContent: "flex-end",
      },
    },
  });
};

export default createAppTheme;