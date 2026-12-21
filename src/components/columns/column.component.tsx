import React from "react";
import {
  FlatList,
  ListRenderItemInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
  ViewabilityConfig,
} from "react-native";
import { RFValue } from "react-native-responsive-fontsize";

import EmptyColumn from "./empty-column.component";
import ColumnHeader from "./header.component";
import { ColumnModel } from "../../models/column-model";
import { CardModel } from "../../models/card-model";
import { COLUMN_MARGIN } from "../../board-consts";
import { KanbanContext } from "../kanban-context.provider";

export type ColumnExternalProps = {
  /**
   * Renders the content of an empty column.
   * @param {ColumnModel} item - The empty column.
   */
  renderEmptyColumn?: (item: ColumnModel) => React.ReactElement;

  /**
   * Renders a custom header for each column.
   * @param {ColumnModel} item - The column.
   * @param {number} numOfCards - Number of cards in the column.
   */
  renderCustomHeader?: (
    item: ColumnModel,
    numOfCards: number
  ) => React.ReactNode;
};

type Props = KanbanContext &
  ColumnExternalProps & {
    column: ColumnModel;
    items: CardModel[];
    onMeasure: (column?: ColumnModel) => void;
    renderCardItem: (item: CardModel) => React.ReactNode;
    movingMode: boolean;
    singleDataColumnAvailable: boolean;
  };

const VIEWABILITY_CONFIG: ViewabilityConfig = {
  itemVisiblePercentThreshold: 1,
  waitForInteraction: false,
};

export class Column extends React.PureComponent<Props> {
  scrollingDown: boolean = false;
  flatList = React.createRef<FlatList<CardModel>>();

  setRefColumn = (ref: View | null) => {
    this.props.column.setRef(ref);
  };

  measureColumn = () => {
    this.props.column.measure();
  };

  scrollToOffset = (offset: number) => {
    this.flatList.current?.scrollToOffset({ animated: true, offset });
  };

  handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const liveOffset = event.nativeEvent.contentOffset.y;
    this.scrollingDown = liveOffset > this.props.column.scrollOffset;
  };

  endScrolling = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { column, onMeasure } = this.props;

    const currentOffset = event.nativeEvent.contentOffset.y;
    const scrollingDownEnded =
      this.scrollingDown && currentOffset >= column.scrollOffset;
    const scrollingUpEnded =
      !this.scrollingDown && currentOffset <= column.scrollOffset;

    if (scrollingDownEnded || scrollingUpEnded) {
      column.setScrollOffset(currentOffset);
      onMeasure();
    }
  };

  onContentSizeChange = (_: number, contentHeight: number) => {
    this.props.column.setContentHeight(contentHeight);
  };

  handleChangeVisibleItems = () => {
    this.props.onMeasure(this.props.column);
  };

  keyExtractor = (item: CardModel, index: number) =>
    item.id ?? `item-index-${index}`;

  render() {
    const {
      column,
      items,
      renderCardItem,
      singleDataColumnAvailable,
      movingMode,
      oneColumnWidth,
      columnWidth,
      renderCustomHeader,
      renderEmptyColumn,
    } = this.props;

    return (
      <View
        ref={this.setRefColumn}
        onLayout={this.measureColumn}
        style={[
          styles.columnContainer,
          singleDataColumnAvailable
            ? { width: oneColumnWidth, marginHorizontal: 0 }
            : { width: columnWidth, marginHorizontal: COLUMN_MARGIN },
        ]}
      >
        {renderCustomHeader ? (
          renderCustomHeader(column, items.length)
        ) : (
          <ColumnHeader column={column} noOfItems={items.length} />
        )}

        <FlatList
          data={items}
          ref={this.flatList}
          onScroll={this.handleScroll}
          decelerationRate={"fast"}
          disableIntervalMomentum={true}
          scrollEventThrottle={0}
          onEndReachedThreshold={0.2}
          onMomentumScrollEnd={this.endScrolling}
          onScrollEndDrag={this.endScrolling}
          onViewableItemsChanged={this.handleChangeVisibleItems}
          viewabilityConfig={VIEWABILITY_CONFIG}
          renderItem={({ item }: ListRenderItemInfo<CardModel>) => (
            <View
              ref={(ref) => item.setRef(ref)}
              onLayout={() => item.validateAndMeasure()}
            >
              {renderCardItem(item)}
            </View>
          )}
          keyExtractor={this.keyExtractor}
          scrollEnabled={!movingMode}
          onContentSizeChange={this.onContentSizeChange}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            renderEmptyColumn ? renderEmptyColumn(column) : <EmptyColumn />
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }
}

export default Column;

const styles = StyleSheet.create({
  columnContainer: {
    flex: 1,
    backgroundColor: "#F2F2F2",
    borderRadius: 15,
    padding: 8,
  },
  listContent: {
    paddingTop: RFValue(5),
  },
});
