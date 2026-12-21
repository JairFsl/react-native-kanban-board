import { ColumnModel } from "../models/column-model";
import { BoardState } from "../models/board-state";
import { CardModel } from "../models/card-model";
import { Rect } from "../models/rect";

export class BoardTools {
  static SCROLL_TRESHOLD = 100;

  static validateAndMeasureBoard(
    boardState: BoardState,
    column: ColumnModel | undefined = undefined
  ) {
    const columns = column
      ? [column]
      : Array.from(boardState.columnsMap.values());

    columns.forEach((col) => {
      col.measure();

      const cards = boardState.columnCardsMap.get(col.id);
      if (!cards) {
        return;
      }

      cards.forEach((card) => {
        card.validateAndMeasure();
      });
    });
  }

  static getScrollingDirection(
    column: ColumnModel,
    scrollY: number | undefined
  ): { offset: number; scrolling: boolean } | undefined {
    const layout = column.dimensions;
    if (!layout) {
      return undefined;
    }

    if (!scrollY) scrollY = 0;

    const upperEnd = layout.y;
    const upper =
      scrollY > upperEnd - this.SCROLL_TRESHOLD &&
      scrollY < upperEnd + this.SCROLL_TRESHOLD;

    const lowerEnd = layout.y + layout.height;
    const lower =
      scrollY > lowerEnd - this.SCROLL_TRESHOLD &&
      scrollY < lowerEnd + this.SCROLL_TRESHOLD;

    const offset = lower ? 1 : upper ? -1 : 0;

    return {
      offset,
      scrolling: lower || upper,
    };
  }

  static findColumn(
    boardState: BoardState,
    x: number
  ): ColumnModel | undefined {
    return this.getVisibleColumns(boardState).find(
      (col) =>
        col.dimensions &&
        x >= col.dimensions.x &&
        x <= col.dimensions.x + col.dimensions.width
    );
  }

  static findCardInColumn(
    column: ColumnModel,
    boardState: BoardState,
    y: number
  ): CardModel | undefined {
    const visibleItems = this.getVisibleCards(column, boardState);
    if (!visibleItems || visibleItems.length === 0) {
      return undefined;
    }

    // The first card's size is used as the template for the hit test.
    const dimensions = { ...visibleItems[0]!.dimensions!, y };

    return this.getCardAtPosition(visibleItems, y, dimensions);
  }

  static getCardAtPosition(
    items: CardModel[],
    y: number,
    dimensions: Rect | undefined
  ): CardModel | undefined {
    if (items.length === 0) {
      return undefined;
    }
    let item = items.find((i) => this.isItemWithinY(y, dimensions, i));

    const firstItem = items[0];
    if (
      !item &&
      firstItem &&
      firstItem.dimensions &&
      y <= firstItem.dimensions.y
    ) {
      item = firstItem;
    }

    const lastItem = items[items.length - 1];
    if (
      !item &&
      lastItem &&
      lastItem.dimensions &&
      y >= lastItem.dimensions.y
    ) {
      item = lastItem;
    }

    return item;
  }

  static isItemWithinY(
    y: number,
    dimensions: Rect | undefined,
    item: CardModel
  ): boolean {
    if (!item.dimensions || !dimensions) {
      return false;
    }

    const itemDimensions = item.dimensions;
    const heightDiff = Math.abs(dimensions.height - itemDimensions.height);

    let isUp;
    let isDown;

    if (heightDiff > itemDimensions.height) {
      isUp = y > itemDimensions.y;
      isDown = y < itemDimensions.y + itemDimensions.height;
    } else if (y < dimensions.y) {
      isUp = y > itemDimensions.y;
      isDown = y < itemDimensions.y + itemDimensions.height - heightDiff;
    } else {
      isUp = y > itemDimensions.y + heightDiff;
      isDown = y < itemDimensions.y + itemDimensions.height;
    }

    return isUp && isDown;
  }

  static getVisibleCards(
    column: ColumnModel,
    boardState: BoardState
  ): CardModel[] {
    const cards = boardState.columnCardsMap.get(column.id) ?? [];
    return cards.filter((x) => x.isRenderedAndVisible);
  }

  static getVisibleColumns(boardState: BoardState): ColumnModel[] {
    return Array.from(boardState.columnsMap.values()).filter(
      (column) => column.isRenderedAndVisible
    );
  }
}
