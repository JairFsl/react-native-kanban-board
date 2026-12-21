import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Badge } from "./badge.component";
import { ColumnModel } from "../../models/column-model";

const DEFAULT_COLOR = "#FF9500";

type Props = {
  column: ColumnModel;
  noOfItems: number;
};

export default class ColumnHeader extends React.PureComponent<Props> {
  render() {
    const { column, noOfItems } = this.props;
    return (
      <View style={styles.container}>
        <View style={styles.columnHeaderContainer}>
          <View
            style={[
              styles.colorDot,
              { backgroundColor: column.color ?? DEFAULT_COLOR },
            ]}
          />
          <Text style={styles.columnHeaderTitle}>{column.title}</Text>
        </View>

        <Badge value={noOfItems} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  columnHeaderContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  colorDot: {
    width: 19,
    height: 19,
    borderRadius: 19,
  },
  columnHeaderTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
});
