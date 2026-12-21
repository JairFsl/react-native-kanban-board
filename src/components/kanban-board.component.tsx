import React, { RefObject } from "react";
import { Animated, StyleSheet, View, StyleProp, ViewStyle } from "react-native";
import {
  GestureEvent,
  HandlerStateChangeEvent,
  LongPressGestureHandler,
  LongPressGestureHandlerEventPayload,
  State as rnState,
} from "react-native-gesture-handler";
import { RFValue } from "react-native-responsive-fontsize";

import { CardModel } from "../models/card-model";
import { ColumnModel } from "../models/column-model";
import { BoardState } from "../models/board-state";
import { BoardTools } from "../utils/board-tools";
import { logError } from "../utils/logger";
import ColumnsSnapContainer, {
  ColumnSnapContainer,
} from "./columns/columns-carousel-container.component";
import Card, { CardExternalProps } from "./cards/card.component";
import Column, { ColumnExternalProps } from "./columns/column.component";
import { KanbanContext, withKanbanContext } from "./kanban-context.provider";

export type KanbanBoardProps = CardExternalProps &
  ColumnExternalProps & {
    /**
     * Columns of the board.
     */
    columns: ColumnModel[];

    /**
     * Cards of the board.
     */
    cards: CardModel[];

    /**
     * Called when a card is dropped.
     * @param {ColumnModel} srcColumn - Column the card was dragged from.
     * @param {ColumnModel} destColumn - Column the card was dropped on.
     * @param {CardModel} item - The dropped card.
     * @param {number} targetIdx - Index of the card in the destination column.
     */
    onDragEnd: (
      srcColumn: ColumnModel,
      destColumn: ColumnModel,
      item: CardModel,
      targetIdx: number
    ) => void;

    /**
     * Style of the board container.
     */
    style: StyleProp<ViewStyle>;

    /**
     * Column shown when the board mounts or refreshes.
     */
    initialColumnIndex: number;

    /**
     * Called with the new index when the user swipes between columns.
     */
    setInitialColumnIndex: React.Dispatch<React.SetStateAction<number>>;
  };

type Props = KanbanContext & KanbanBoardProps;

type State = {
  boardState: BoardState;
  columns: ColumnModel[];
  pan: Animated.ValueXY;
  startingX: number;
  startingY: number;
  movingMode: boolean;
  draggedItem: CardModel | undefined;
  srcColumnId: string | undefined;
  draggedItemWidth: number;
  draggedItemHeight: number;
};

const NO_CARDS: CardModel[] = [];
const SNAP_DELAY_MS = 500;
const COLUMN_SCROLL_THROTTLE_MS = 50;

/** Position of the dragged card relative to the point where the drag started. */
function dragOffset(dx: number, dy: number, width: number, height: number) {
  return {
    x: dx - width / 2 + RFValue(30),
    y: dy - height / 2 - RFValue(120),
  };
}

class KanbanBoard extends React.PureComponent<Props, State> {
  carouselRef: RefObject<ColumnSnapContainer | null> =
    React.createRef<ColumnSnapContainer>();
  columnListViewsMap = new Map<string, Column>();
  scrollTimeout: ReturnType<typeof setTimeout> | undefined;
  snapTimeout: ReturnType<typeof setTimeout> | undefined;
  cardRenderer:
    | { deps: unknown[]; render: (item: CardModel) => React.ReactNode }
    | undefined;

  constructor(props: Props) {
    super(props);

    this.state = {
      boardState: {
        columnCardsMap: new Map(),
        columnsMap: new Map(),
      },
      columns: [],
      pan: new Animated.ValueXY(),
      startingX: 0,
      startingY: 0,
      movingMode: false,
      draggedItem: undefined,
      srcColumnId: undefined,
      draggedItemWidth: 0,
      draggedItemHeight: 0,
    };
  }

  componentDidMount() {
    this.refreshBoard(this.props.columns, this.props.cards);
  }

  componentDidUpdate(prevProps: Props) {
    const { columns, cards } = this.props;

    if (prevProps.columns !== columns || prevProps.cards !== cards) {
      this.refreshBoard(columns, cards);
    }
  }

  componentWillUnmount() {
    clearTimeout(this.scrollTimeout);
    clearTimeout(this.snapTimeout);
  }

  refreshBoard(columns: ColumnModel[], cards: CardModel[]) {
    const columnsMap = new Map<string, ColumnModel>();
    const columnCardsMap = new Map<string, CardModel[]>();

    columns.forEach((column) => {
      columnsMap.set(column.id, column);
      columnCardsMap.set(column.id, []);
    });

    cards.forEach((card) => {
      columnCardsMap.get(card.columnId)?.push(card);
    });

    this.setState({
      boardState: { columnsMap, columnCardsMap },
      columns: Array.from(columnsMap.values()),
    });
  }

  measureBoard = (column?: ColumnModel) => {
    BoardTools.validateAndMeasureBoard(this.state.boardState, column);
  };

  onHandlerStateChange = (
    event: HandlerStateChangeEvent<LongPressGestureHandlerEventPayload>
  ) => {
    const { state } = event.nativeEvent;

    if (state === rnState.ACTIVE) {
      this.onDragStart(event);
    } else if (state === rnState.END || state === rnState.CANCELLED) {
      this.onDragEnd();
    }
  };

  scrollColumn(column: ColumnModel, direction: number) {
    if (this.scrollTimeout || !this.state.movingMode) {
      return;
    }

    const scrollOffset = column.scrollOffset + 40 * direction;
    column.setScrollOffset(scrollOffset);
    this.columnListViewsMap.get(column.id)?.scrollToOffset(scrollOffset);

    this.scrollTimeout = setTimeout(() => {
      this.scrollTimeout = undefined;
    }, COLUMN_SCROLL_THROTTLE_MS);
  }

  onDragStart(
    event: HandlerStateChangeEvent<LongPressGestureHandlerEventPayload>
  ) {
    const { boardState, movingMode, pan } = this.state;
    const { absoluteX, absoluteY } = event.nativeEvent;

    if (movingMode) {
      return;
    }

    const column = BoardTools.findColumn(boardState, absoluteX);
    if (!column) {
      return;
    }

    const item = BoardTools.findCardInColumn(column, boardState, absoluteY);
    if (!item || !item.dimensions || !item.columnId) {
      return;
    }

    const { width, height } = item.dimensions;
    pan.setValue(dragOffset(0, 0, width, height));

    // The original card stays in place, hidden, while a copy follows the finger.
    item.hide();
    this.setState({
      movingMode: true,
      draggedItem: item,
      srcColumnId: item.columnId,
      startingX: absoluteX,
      startingY: absoluteY,
      draggedItemWidth: width,
      draggedItemHeight: height,
    });
  }

  onGestureEvent = (
    event: GestureEvent<LongPressGestureHandlerEventPayload>
  ) => {
    try {
      const { deviceWidth } = this.props;
      const {
        boardState,
        draggedItem,
        movingMode,
        startingX,
        startingY,
        draggedItemWidth,
        draggedItemHeight,
      } = this.state;

      if (!movingMode || !draggedItem) {
        return;
      }

      const { absoluteX: dragX, absoluteY: dragY } = event.nativeEvent;

      this.state.pan.setValue(
        dragOffset(
          dragX - startingX,
          dragY - startingY,
          draggedItemWidth,
          draggedItemHeight
        )
      );

      this.handleEdgeSnap(dragX, deviceWidth);

      const targetColumn = BoardTools.findColumn(boardState, dragX);
      if (!targetColumn) {
        return;
      }

      this.moveCard(draggedItem, targetColumn);

      const scrollResult = BoardTools.getScrollingDirection(
        targetColumn,
        dragY
      );
      if (scrollResult?.scrolling) {
        this.scrollColumn(targetColumn, scrollResult.offset);
      }
    } catch (error) {
      logError("onGestureEvent", error);
    }
  };

  /** Snaps to the previous/next column while a card is held near the screen edge. */
  handleEdgeSnap(dragX: number, deviceWidth: number) {
    const snapMargin = RFValue(50);
    const nearLeftEdge = dragX < snapMargin;
    const nearRightEdge = dragX > deviceWidth - snapMargin;

    if (!nearLeftEdge && !nearRightEdge) {
      clearTimeout(this.snapTimeout);
      this.snapTimeout = undefined;
      return;
    }

    if (this.snapTimeout) {
      return;
    }

    this.snapTimeout = setTimeout(() => {
      if (nearLeftEdge) {
        this.carouselRef.current?.snapToPrev();
      } else {
        this.carouselRef.current?.snapToNext();
      }
      this.snapTimeout = undefined;
    }, SNAP_DELAY_MS);
  }

  onDragEnd() {
    const { draggedItem, srcColumnId, boardState } = this.state;

    clearTimeout(this.snapTimeout);
    this.snapTimeout = undefined;

    if (!draggedItem) {
      this.setState({ movingMode: false });
      return;
    }

    try {
      draggedItem.show();

      const srcColumn = boardState.columnsMap.get(srcColumnId!)!;
      const destColumn = boardState.columnsMap.get(draggedItem.columnId)!;
      const targetCardIndex =
        boardState.columnCardsMap.get(destColumn.id)?.indexOf(draggedItem) ?? 0;

      this.props.onDragEnd(srcColumn, destColumn, draggedItem, targetCardIndex);
    } catch (error) {
      logError("onDragEnd", error);
    }

    this.setState({
      movingMode: false,
      draggedItem: undefined,
      startingX: 0,
      startingY: 0,
    });

    requestAnimationFrame(() => this.measureBoard());
  }

  moveCard(draggedItem: CardModel, targetColumn: ColumnModel) {
    try {
      const fromColumn = this.state.boardState.columnsMap.get(
        draggedItem.columnId
      );

      if (fromColumn && targetColumn.id !== fromColumn.id) {
        this.moveToOtherColumn(draggedItem, fromColumn, targetColumn);
      }
    } catch (error) {
      logError("moveCard", error);
    }
  }

  moveToOtherColumn(
    item: CardModel,
    fromColumn: ColumnModel,
    toColumn: ColumnModel
  ) {
    const { boardState } = this.state;
    const columnCardsMap = new Map(boardState.columnCardsMap);

    columnCardsMap.set(
      fromColumn.id,
      (columnCardsMap.get(fromColumn.id) ?? []).filter((x) => x.id !== item.id)
    );
    columnCardsMap.set(toColumn.id, [
      item,
      ...(columnCardsMap.get(toColumn.id) ?? []),
    ]);

    item.columnId = toColumn.id;
    item.invalidate();

    this.setState({ boardState: { ...boardState, columnCardsMap } });

    requestAnimationFrame(() => this.measureBoard());
  }

  cardPressed = (card: CardModel) => {
    const { onCardPress } = this.props;

    if (this.state.movingMode || !onCardPress) {
      return;
    }

    onCardPress(card);
  };

  onScrollEnd = (index: number) => {
    this.measureBoard();
    this.props.setInitialColumnIndex(index);
  };

  setColumnRef = (columnId: string, ref: Column | null) => {
    if (ref) {
      this.columnListViewsMap.set(columnId, ref);
    }
  };

  renderCard = (item: CardModel, hidden: boolean = item.isHidden) => {
    const {
      renderCardContent,
      cardContainerStyle,
      cardTitleTextStyle,
      cardSubtitleTextStyle,
      cardContentTextStyle,
    } = this.props;

    return (
      <Card
        model={item}
        hidden={hidden}
        onCardPress={this.cardPressed}
        renderCardContent={renderCardContent}
        cardContainerStyle={cardContainerStyle}
        cardTitleTextStyle={cardTitleTextStyle}
        cardSubtitleTextStyle={cardSubtitleTextStyle}
        cardContentTextStyle={cardContentTextStyle}
      />
    );
  };

  /** Card renderer that only changes when a card-related prop changes, so columns can skip re-renders. */
  getCardRenderer() {
    const {
      renderCardContent,
      cardContainerStyle,
      cardTitleTextStyle,
      cardSubtitleTextStyle,
      cardContentTextStyle,
    } = this.props;
    const deps = [
      renderCardContent,
      cardContainerStyle,
      cardTitleTextStyle,
      cardSubtitleTextStyle,
      cardContentTextStyle,
    ];

    const cached = this.cardRenderer;
    if (!cached || deps.some((dep, i) => dep !== cached.deps[i])) {
      this.cardRenderer = { deps, render: (item) => this.renderCard(item) };
    }

    return this.cardRenderer!.render;
  }

  renderDragCard() {
    const { cardWidth } = this.props;
    const { draggedItem, movingMode, pan, startingX, startingY } = this.state;

    if (!draggedItem || !movingMode) {
      return null;
    }

    return (
      <Animated.View
        style={[
          styles.dragCard,
          {
            left: startingX,
            top: startingY,
            width: cardWidth - 16,
            transform: [{ translateX: pan.x }, { translateY: pan.y }],
          },
        ]}
      >
        {this.renderCard(draggedItem, false)}
      </Animated.View>
    );
  }

  renderColumn = (column: ColumnModel, singleDataColumnAvailable: boolean) => {
    const { renderCustomHeader, renderEmptyColumn } = this.props;
    const { movingMode, boardState } = this.state;

    return (
      <Column
        ref={(ref) => {
          this.setColumnRef(column.id, ref);
        }}
        key={column.id}
        column={column}
        items={boardState.columnCardsMap.get(column.id) ?? NO_CARDS}
        onMeasure={this.measureBoard}
        renderCustomHeader={renderCustomHeader}
        renderCardItem={this.getCardRenderer()}
        movingMode={movingMode}
        singleDataColumnAvailable={singleDataColumnAvailable}
        renderEmptyColumn={renderEmptyColumn}
        deviceWidth={this.props.deviceWidth}
        isLandscape={this.props.isLandscape}
        columnWidth={this.props.columnWidth}
        oneColumnWidth={this.props.oneColumnWidth}
        cardWidth={this.props.cardWidth}
        displayedColumns={this.props.displayedColumns}
      />
    );
  };

  render() {
    const { deviceWidth, cardWidth, style } = this.props;
    const { columns, movingMode } = this.state;

    return (
      <View style={[styles.boardContainer, style]}>
        <LongPressGestureHandler
          maxDist={Number.MAX_SAFE_INTEGER}
          onGestureEvent={this.onGestureEvent}
          onHandlerStateChange={this.onHandlerStateChange}
        >
          <View style={styles.boardContainer}>
            <ColumnsSnapContainer
              ref={this.carouselRef}
              data={columns}
              onScrollEndDrag={this.onScrollEnd}
              scrollEnabled={!movingMode}
              renderItem={this.renderColumn}
              sliderWidth={deviceWidth}
              itemWidth={cardWidth}
              deviceWidth={this.props.deviceWidth}
              isLandscape={this.props.isLandscape}
              columnWidth={this.props.columnWidth}
              oneColumnWidth={this.props.oneColumnWidth}
              cardWidth={this.props.cardWidth}
              displayedColumns={this.props.displayedColumns}
              initialColumnIndex={this.props.initialColumnIndex}
              setInitialColumnIndex={this.props.setInitialColumnIndex}
            />

            {this.renderDragCard()}
          </View>
        </LongPressGestureHandler>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  boardContainer: {
    flex: 1,
  },
  dragCard: {
    position: "absolute",
  },
});

const WrappedKanbanBoard: React.ComponentType<KanbanBoardProps> =
  withKanbanContext<KanbanBoardProps>(KanbanBoard);

export default WrappedKanbanBoard;
