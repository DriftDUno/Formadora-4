import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView
} from 'react-native';
import * as Location from 'expo-location';
import theme from './theme.json';
import {
  MapPinIcon,
  SearchIcon,
  UtensilsIcon,
  CompassIcon
} from './src/components/SvgIcons';

interface Coordenadas {
  latitude: number;
  longitude: number;
}

interface Restaurante {
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    house_number?: string;
    suburb?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

export default function App() {
  const [localizacao, setLocalizacao] = useState<Coordenadas | null>(null);
  const [restaurantes, setRestaurantes] = useState<Restaurante[]>([]);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [buscaRealizada, setBuscaRealizada] = useState<boolean>(false);

  const localizar = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão Negada', 'Permissão de localização negada.');
        return;
      }

      const posicao = await Location.getCurrentPositionAsync({});
      setLocalizacao({
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
      });
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível obter a localização atual do dispositivo.');
    }
  };

  const buscarRestaurantes = async () => {
    setCarregando(true);
    setBuscaRealizada(true);
    try {
      let url = 'https://nominatim.openstreetmap.org/search?q=restaurante&format=json&addressdetails=1';
      
      if (localizacao) {
        const { latitude, longitude } = localizacao;
        // Cria uma caixa delimitadora de cerca de 10km ao redor do usuário para buscar restaurantes locais
        const delta = 0.05;
        const left = longitude - delta;
        const top = latitude + delta;
        const right = longitude + delta;
        const bottom = latitude - delta;
        url += `&viewbox=${left},${top},${right},${bottom}&bounded=1`;
      }

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'FoodFinderApp/1.0',
        },
      });

      if (!response.ok) {
        throw new Error('Erro na requisição à API');
      }

      const data = await response.json();
      setRestaurantes(data);
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Ocorreu um erro ao buscar os restaurantes na API.');
    } finally {
      setCarregando(false);
    }
  };

  const formatarEndereco = (restaurante: Restaurante) => {
    if (!restaurante.address) {
      return restaurante.display_name;
    }

    const { road, house_number, suburb, city, town, village, state } = restaurante.address;
    const partes: string[] = [];

    if (road) {
      partes.push(house_number ? `${road}, ${house_number}` : road);
    }
    if (suburb) {
      partes.push(suburb);
    }
    
    const localidade = city || town || village;
    if (localidade) {
      partes.push(localidade);
    }
    if (state) {
      partes.push(state);
    }

    return partes.length > 0 ? partes.join(' - ') : restaurante.display_name;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Food Finder</Text>
        <Text style={styles.headerSubtitle}>Encontre os melhores restaurantes próximos</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Card de Localização */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <CompassIcon size={24} color={theme.colors.primary} />
            <Text style={styles.cardTitle}>Sua Localização</Text>
          </View>

          <View style={styles.coordContainer}>
            <View style={styles.coordBox}>
              <Text style={styles.coordLabel}>Latitude</Text>
              <Text style={styles.coordValue}>
                {localizacao ? localizacao.latitude.toFixed(6) : '--'}
              </Text>
            </View>
            <View style={styles.coordDivider} />
            <View style={styles.coordBox}>
              <Text style={styles.coordLabel}>Longitude</Text>
              <Text style={styles.coordValue}>
                {localizacao ? localizacao.longitude.toFixed(6) : '--'}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.buttonSecondary} onPress={localizar}>
            <MapPinIcon size={18} color={theme.colors.primary} />
            <Text style={styles.buttonSecondaryText}>Obter Localização</Text>
          </TouchableOpacity>
        </View>

        {/* Seção de Ações / Buscar */}
        <TouchableOpacity style={styles.buttonPrimary} onPress={buscarRestaurantes}>
          <SearchIcon size={20} color={theme.colors.textPrimary} />
          <Text style={styles.buttonPrimaryText}>Buscar Restaurantes</Text>
        </TouchableOpacity>

        {/* Resultados */}
        <View style={styles.resultsContainer}>
          <Text style={styles.sectionTitle}>Restaurantes Encontrados</Text>

          {carregando ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Buscando restaurantes próximos...</Text>
            </View>
          ) : buscaRealizada && restaurantes.length === 0 ? (
            <View style={styles.centerContainer}>
              <Text style={styles.emptyText}>Nenhum restaurante encontrado</Text>
            </View>
          ) : restaurantes.length > 0 ? (
            restaurantes.map((item, index) => (
              <View key={index} style={styles.restaurantCard}>
                <View style={styles.restaurantHeader}>
                  <UtensilsIcon size={20} color={theme.colors.primary} />
                  <Text style={styles.restaurantName} numberOfLines={1}>
                    {item.display_name.split(',')[0]}
                  </Text>
                </View>

                <Text style={styles.restaurantAddress} numberOfLines={2}>
                  {formatarEndereco(item)}
                </Text>

                <View style={styles.restaurantCoords}>
                  <Text style={styles.restaurantCoordText}>
                    Lat: {parseFloat(item.lat).toFixed(5)}
                  </Text>
                  <Text style={styles.restaurantCoordText}>
                    Lon: {parseFloat(item.lon).toFixed(5)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.centerContainer}>
              <Text style={styles.infoText}>
                Obtenha sua localização e clique em buscar para listar os estabelecimentos.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surface,
  },
  headerTitle: {
    fontSize: theme.typography.fontSize.title,
    fontWeight: theme.typography.fontWeight.bold as any,
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  scrollContainer: {
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  cardTitle: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.semibold as any,
    color: theme.colors.textPrimary,
    marginLeft: theme.spacing.sm,
  },
  coordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceSecondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  coordBox: {
    flex: 1,
    alignItems: 'center',
  },
  coordLabel: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: theme.spacing.xs,
  },
  coordValue: {
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold as any,
    color: theme.colors.textPrimary,
  },
  coordDivider: {
    width: 1,
    height: '80%',
    backgroundColor: theme.colors.surface,
  },
  buttonPrimary: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  buttonPrimaryText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.semibold as any,
    marginLeft: theme.spacing.sm,
  },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSecondaryText: {
    color: theme.colors.primary,
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.semibold as any,
    marginLeft: theme.spacing.sm,
  },
  resultsContainer: {
    marginTop: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.xl,
    fontWeight: theme.typography.fontWeight.semibold as any,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.spacing.md,
  },
  emptyText: {
    color: theme.colors.accent,
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.medium as any,
    textAlign: 'center',
  },
  infoText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  restaurantCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  restaurantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  restaurantName: {
    fontSize: theme.typography.fontSize.md,
    fontWeight: theme.typography.fontWeight.semibold as any,
    color: theme.colors.textPrimary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  restaurantAddress: {
    fontSize: theme.typography.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
    paddingLeft: theme.spacing.lg + theme.spacing.xs,
  },
  restaurantCoords: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSecondary,
    paddingTop: theme.spacing.sm,
  },
  restaurantCoordText: {
    fontSize: theme.typography.fontSize.xs,
    color: theme.colors.textMuted,
    marginLeft: theme.spacing.md,
  },
});
