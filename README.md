# React Native Kanban Board (fork)

Drag-and-drop Kanban board for React Native, built with `react-native-gesture-handler`.

This is a fork of [`@intechnity/react-native-kanban-board`](https://github.com/Intechnity-com/react-native-kanban-board), which hasn't been updated since 2023. I customized and optimized it for a **production app for automotive service management**: custom column headers, per-column colors, card counters, a board that stays on the selected column across data refreshes, and fixes to drag behavior and rendering performance.

> ⚠️ This fork is tailored to that app. The card model has domain-specific fields (vehicle plate, model, model year, contact), so its API is **not compatible** with the original library. See [Breaking changes](#breaking-changes-from-the-original).

<!-- Grave um GIF da versão modificada e descomente:
<img src="./docs/demo.gif" height="500" alt="Kanban board demo">
-->

## What's different in this fork

### Features
- **Custom column header**: `renderCustomHeader(column, numOfCards)` renders any component as a column header and receives the number of cards in the column.
- **Per-column color**: `ColumnModel` takes a `color`, shown as a colored dot next to the title in the default header.
- **Card counter**: the default header shows a badge with the number of cards in each column.
- **Controlled current column**: `initialColumnIndex` / `setInitialColumnIndex` keep the board on the column the user was looking at when the data refreshes, instead of jumping back to the first one.
- **Live updates**: the board refreshes when either `columns` or `cards` change (the original required both to change), without re-running animations.
- **Moved cards go to the top** of the destination column.
- **Column name on the card**: `CardModel` stores `columnName` alongside `columnId`.

### Performance
- Board, columns and cards converted to `React.PureComponent` to avoid unnecessary re-renders.
- Column `FlatList` tuning (`decelerationRate`, `disableIntervalMomentum`, `onEndReachedThreshold`) and stable keys for cards without an id.

### Fixes and UI
- The dragged card follows the finger correctly (gesture offset fix), and the rotation animation while dragging was removed.
- Card shadow removed on Android, plus layout fixes for the last column, the pagination dots and the header.
- Fixed the initial column index when the board mounts.
- The board no longer wraps itself in `GestureHandlerRootView`, so it doesn't create a nested root view: the app provides one (as recommended by `react-native-gesture-handler`).

The upgrade to React Native 0.76 / React 19 and the related type fixes were done by [@1NxT](https://github.com/1NxT).

## Installation

Not published to npm. Install it from GitHub, together with its runtime dependencies:

```sh
npm install github:JairFsl/react-native-kanban-board react-native-gesture-handler react-native-responsive-fontsize
```

Metro uses the TypeScript sources directly (`"react-native": "src/index"` in `package.json`).

Wrap your app (or the screen) in `GestureHandlerRootView` from `react-native-gesture-handler`.

## Usage

```tsx
import { useState } from "react";
import { Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KanbanBoard, ColumnModel, CardModel } from "react-native-kanban-board";

const columns = [
  // id, title, color, value
  new ColumnModel("todo", "To do", "#FF9500", 1),
  new ColumnModel("doing", "In progress", "#007AFF", 2),
  new ColumnModel("done", "Done", "#34C759", 3),
];

const cards = [
  new CardModel(
    "card-1", // id
    "todo", // columnId
    "To do", // columnName
    "Brake inspection", // title
    "John Doe", // contato (contact)
    "ABC1D23", // placa (plate)
    "2021", // anoModelo (model year)
    "Corolla", // modelo (model)
    "Scheduled for today", // subtitle
    "2025-01-15", // data (date)
    "pending", // status
    1 // sortOrder
  ),
];

export function Board() {
  const [columnIndex, setColumnIndex] = useState(0);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KanbanBoard
        columns={columns}
        cards={cards}
        style={{ flex: 1 }}
        initialColumnIndex={columnIndex}
        setInitialColumnIndex={setColumnIndex}
        onDragEnd={(srcColumn, destColumn, item, targetIdx) => {
          // persist the move
        }}
        onCardPress={(card) => {
          // open details
        }}
        renderCustomHeader={(column, numOfCards) => (
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: column.color, fontWeight: "bold" }}>{column.title}</Text>
            <Text>{numOfCards}</Text>
          </View>
        )}
      />
    </GestureHandlerRootView>
  );
}
```

## API

### `KanbanBoard` props

| Prop | Type | Required | Description |
|---|---|---|---|
| `columns` | `ColumnModel[]` | ✅ | Columns of the board. |
| `cards` | `CardModel[]` | ✅ | Cards of the board. |
| `onDragEnd` | `(srcColumn, destColumn, item, targetIdx) => void` | ✅ | Called when a card is dropped. |
| `style` | `StyleProp<ViewStyle>` | ✅ | Style of the board container. |
| `initialColumnIndex` | `number` | ✅ | Column shown when the board mounts or refreshes. **New in this fork.** |
| `setInitialColumnIndex` | `Dispatch<SetStateAction<number>>` | ✅ | Called with the new index when the user swipes between columns. **New in this fork.** |
| `onCardPress` | `(card: CardModel) => void` | | Called when a card is pressed. |
| `renderCustomHeader` | `(column: ColumnModel, numOfCards: number) => ReactNode` | | Custom column header. **New in this fork.** |
| `renderCardContent` | `(card: CardModel) => ReactNode \| null` | | Custom card content. |
| `renderEmptyColumn` | `(column: ColumnModel) => ReactElement` | | Custom content for an empty column. |
| `cardContainerStyle` | `StyleProp<ViewStyle>` | | Style of the card container. |
| `cardTitleTextStyle` | `StyleProp<TextStyle>` | | Style of the card title. |
| `cardSubtitleTextStyle` | `StyleProp<TextStyle>` | | Style of the card subtitle. |
| `cardContentTextStyle` | `StyleProp<TextStyle>` | | Style of the card content text. |

### Models

- `new ColumnModel(id, title, color, value)`
- `new CardModel(id, columnId, columnName, title, contato, placa, anoModelo, modelo, subtitle, data, status, sortOrder)`

The default card shows `title`, `subtitle` and `contato`. Use `renderCardContent` to display the other fields.

## Breaking changes from the original

| Original | This fork |
|---|---|
| `new ColumnModel(id, title, value)` | `new ColumnModel(id, title, color, value)` |
| `CardModel` with `description`, `tags` and `item` | `CardModel` with `columnName`, `contato`, `placa`, `anoModelo`, `modelo`, `data` and `status` (tags were removed) |
| `columnHeaderContainerStyle`, `columnHeaderTitleStyle` | Removed: use `renderCustomHeader` |
| Board wrapped in `GestureHandlerRootView` | The app provides `GestureHandlerRootView` |
| — | `initialColumnIndex` and `setInitialColumnIndex` are required |
| Empty column text "Empty" | "Vazio" (pt-BR); customize with `renderEmptyColumn` |

## Credits

Based on [`@intechnity/react-native-kanban-board`](https://github.com/Intechnity-com/react-native-kanban-board) by Intechnity. Fork maintained by [Jair Francisco](https://www.linkedin.com/in/jairfsl/).

## License

MIT
