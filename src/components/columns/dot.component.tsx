import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

type Props = {
  color: string;
  style?: StyleProp<ViewStyle>;
};

export class Dot extends React.PureComponent<Props> {
  render() {
    const { color, style } = this.props;

    return <View style={[styles.dot, { backgroundColor: color }, style]} />;
  }
}

const styles = StyleSheet.create({
  dot: {
    height: 10,
    width: 10,
    borderRadius: 5,
    margin: 5,
  },
});
