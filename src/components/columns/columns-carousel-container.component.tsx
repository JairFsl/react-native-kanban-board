import React, { RefObject } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { COLUMN_MARGIN } from "../../board-consts";
import { Dot } from "./dot.component";
import { KanbanContext } from "../kanban-context.provider";
import { ColumnModel } from "../../models/column-model";

type Props = KanbanContext & {
  data: ColumnModel[];
  itemWidth: number;
  onScrollEndDrag: (index: number) => void;
  renderItem: (
    item: ColumnModel,
    singleDataColumnAvailable: boolean
  ) => React.ReactNode;
  sliderWidth: number;
  scrollEnabled: boolean;
  initialColumnIndex: number;
  setInitialColumnIndex: React.Dispatch<React.SetStateAction<number>>;
};

type State = {
  oneColumnActiveItemIndex: number;
  scrollOffsetX: number;
};

export class ColumnSnapContainer extends React.PureComponent<Props, State> {
  carouselRef: RefObject<ScrollView | null> = React.createRef<ScrollView>();
  mountTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor(props: Props) {
    super(props);

    this.state = {
      oneColumnActiveItemIndex: props.initialColumnIndex,
      scrollOffsetX: 0,
    };
  }

  /** Distance between the start of two consecutive columns. */
  get snapInterval() {
    return this.props.itemWidth + COLUMN_MARGIN;
  }

  componentDidMount() {
    this.mountTimeout = setTimeout(() => {
      this.scrollToItem(this.props.initialColumnIndex);
    }, 100);
  }

  componentWillUnmount() {
    clearTimeout(this.mountTimeout);
  }

  componentDidUpdate(prevProps: Props) {
    if (
      this.props.displayedColumns === 1 &&
      (prevProps.itemWidth !== this.props.itemWidth ||
        prevProps.sliderWidth !== this.props.sliderWidth)
    ) {
      this.scrollToItem(this.state.oneColumnActiveItemIndex);
    }
  }

  onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    this.onScrollEnd(event.nativeEvent.contentOffset.x);
  };

  onScrollEnd = (offsetX: number) => {
    const activeItemIndex = Math.round(offsetX / this.snapInterval);
    this.setState({
      oneColumnActiveItemIndex: activeItemIndex,
      scrollOffsetX: offsetX,
    });

    this.props.onScrollEndDrag(activeItemIndex);
  };

  snapToPrev = () => {
    const { scrollOffsetX } = this.state;

    if (scrollOffsetX <= 0) {
      return;
    }

    this.scrollToOffset(Math.max(0, scrollOffsetX - this.snapInterval));
  };

  snapToNext = () => {
    const maxScrollOffsetX = (this.props.data.length - 1) * this.snapInterval;

    this.scrollToOffset(
      Math.min(maxScrollOffsetX, this.state.scrollOffsetX + this.snapInterval)
    );
  };

  scrollToItem(index: number) {
    this.scrollToOffset(index * this.snapInterval);
  }

  scrollToOffset(offsetX: number) {
    offsetX = Math.round(offsetX);
    this.carouselRef.current?.scrollTo({ x: offsetX, y: 0, animated: true });

    if (Platform.OS === "android") {
      // Android does not fire onMomentumScrollEnd for programmatic scrolls.
      this.onScrollEnd(offsetX);
    }
  }

  render() {
    const { data, displayedColumns, scrollEnabled, sliderWidth } = this.props;
    const { oneColumnActiveItemIndex } = this.state;

    const singleColumnDisplay = displayedColumns === 1;
    const singleDataColumnAvailable = data.length === 1;

    return (
      <View style={styles.container}>
        <ScrollView
          ref={this.carouselRef}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          automaticallyAdjustContentInsets={true}
          directionalLockEnabled={true}
          pinchGestureEnabled={false}
          scrollsToTop={false}
          renderToHardwareTextureAndroid={true}
          scrollEnabled={scrollEnabled}
          style={[styles.scrollContainer, { width: sliderWidth }]}
          contentContainerStyle={[
            styles.contentContainer,
            { paddingLeft: COLUMN_MARGIN },
          ]}
          horizontal={true}
          scrollEventThrottle={16}
          snapToInterval={this.snapInterval}
          onMomentumScrollEnd={this.onMomentumScrollEnd}
        >
          {data.map((item, index) => (
            <View
              key={`carousel-item-${index}`}
              style={{
                width: this.props.itemWidth,
                marginRight:
                  data.length - 1 === index
                    ? COLUMN_MARGIN + 15
                    : COLUMN_MARGIN,
              }}
            >
              {this.props.renderItem(item, singleDataColumnAvailable)}
            </View>
          ))}
        </ScrollView>

        {singleColumnDisplay && (
          <View style={styles.positionIndicatorContainer}>
            {data.map((_, index) => (
              <Dot
                key={`carousel-pos-indicator-${index}`}
                color={
                  oneColumnActiveItemIndex === index ? "#000000" : "#DDDDDD"
                }
                style={styles.positionIndicator}
              />
            ))}
          </View>
        )}
      </View>
    );
  }
}

export default ColumnSnapContainer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexDirection: "row",
  },
  contentContainer: {
    paddingVertical: 8,
  },
  positionIndicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    height: 20,
  },
  positionIndicator: {
    marginHorizontal: 8,
  },
});
