import { View, Text, StyleSheet } from "react-native";

export default function library() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Library</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0A0A0A",
        justifyContent: "center",
        alignItems: "center",
    },
    title: {
        color: "#FFFFFF",
        fontSize: 28,
        fontWeight: "bold",
    },
});