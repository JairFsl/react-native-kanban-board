import React from "react";
import {
  TouchableOpacity,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  TextStyle,
} from "react-native";

import { CardModel } from "../../models/card-model";

export type CardExternalProps = {
  /**
   * Called when a card is pressed.
   * @param {CardModel} model - The pressed card.
   */
  onCardPress?: (model: CardModel) => void;

  /**
   * Renders custom card content, replacing the default one.
   * @param {CardModel} model - The card to render.
   */
  renderCardContent?(model: CardModel): React.ReactNode | null;

  /**
   * Style of the card container.
   */
  cardContainerStyle?: StyleProp<ViewStyle>;

  /**
   * Style of the card title.
   */
  cardTitleTextStyle?: StyleProp<TextStyle>;

  /**
   * Style of the card subtitle.
   */
  cardSubtitleTextStyle?: StyleProp<TextStyle>;

  /**
   * Style of the card content text.
   */
  cardContentTextStyle?: StyleProp<TextStyle>;
};

type Props = CardExternalProps & {
  model: CardModel;
  hidden: boolean;
};

class Card extends React.PureComponent<Props> {
  onPress = () => {
    const { onCardPress, model } = this.props;

    if (!onCardPress) {
      return;
    }

    onCardPress(model);
  };

  render() {
    const {
      model,
      hidden,
      renderCardContent,
      cardContainerStyle,
      cardTitleTextStyle,
      cardSubtitleTextStyle,
      cardContentTextStyle,
    } = this.props;

    return (
      <View
        style={[styles.container, cardContainerStyle, hidden && styles.hidden]}
      >
        <TouchableOpacity onPress={this.onPress}>
          {renderCardContent && renderCardContent(model)}

          {!renderCardContent && (
            <React.Fragment>
              <View style={styles.cardHeaderContainer}>
                <View style={styles.cardTitleContainer}>
                  <Text style={[styles.cardTitleText, cardTitleTextStyle]}>
                    {model.title}
                  </Text>
                </View>
                <Text style={cardSubtitleTextStyle}>{model.subtitle}</Text>
              </View>
              <View style={styles.cardContentContainer}>
                <Text style={[styles.cardContentText, cardContentTextStyle]}>
                  {model.contato}
                </Text>
              </View>
            </React.Fragment>
          )}
        </TouchableOpacity>
      </View>
    );
  }
}

export default Card;

const styles = StyleSheet.create({
  container: {
    borderColor: "#E3E3E3",
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    backgroundColor: "#FFFFFF",
    marginBottom: 16,
  },
  hidden: {
    opacity: 0,
  },
  cardHeaderContainer: {
    marginBottom: 16,
  },
  cardTitleContainer: {
    marginBottom: 8,
  },
  cardTitleText: {
    fontWeight: "bold",
  },
  cardContentContainer: {
    marginBottom: 16,
  },
  cardContentText: {
    fontWeight: "bold",
  },
});
